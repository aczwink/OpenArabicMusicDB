/**
 * OpenArabicMusicDB
 * Copyright (C) 2026 Amir Czwink (amir130@hotmail.de)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 * 
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * */
import { OAMDB_MusicalPerformance_Document, OAMDB_MusicalPerformance_Section, OAMDB_MusicalScore_Event, OAMDB_MusicalScore_EventType, OAMDB_MusicalScore_NoteLanguage, OAMDB_RhythmDefinition, OpenArabicMusicDBJins, OpenArabicMusicDBMaqam } from "@aczwink/openarabicmusicdb-domain";
import { MusicEvent, MusicEventType, PieceMetaInformation, Section, Score } from "./model/score";
import { Accidental, NaturalNote, OctavePitch } from "@aczwink/openarabicmusicdb-domain/dist/OctavePitch";
import "@aczwink/acts-util-core";
import { LilyPondNoteLanguage } from "./lilypond/notes";
import { FullPitch } from "./model/FullPitch";
import { ParseLilyPondChords, ParseLilyPondDuration, ParseLilyPondNote, ParseLilypondPitch } from "./lilypond/parsing";
import { ChordVoicing, Note, NoteFlag, NoteOrRest } from "./model/Note";
import { Dictionary, Fraction } from "@aczwink/acts-util-core";
import { NoteLanguageParser } from "./model/NoteLanguageParser";
import { ArabicNoteLanguageParser } from "./arabic-note-language/ArabicNoteLanguageParser";
import { GetMaqamIntervals, ResolveScalePitches } from "./maqam";
import { ResolveClosestOctave } from "./pitches";

interface EvaluationContext
{
    chordLanguage?: LilyPondNoteLanguage;
    melodyParser: NoteLanguageParser;
}

export interface PieceEnvironment
{
    ajnas: Dictionary<OpenArabicMusicDBJins>;
    maqamat: Dictionary<OpenArabicMusicDBMaqam>;
    rhythms: Dictionary<OAMDB_RhythmDefinition>;
}

interface EvaluationState
{
    currentDuration: Fraction;
    currentDurationChords: Fraction;
    currentMaqam: Map<NaturalNote, Accidental>;
    currentMeasure: {
        accidentals: Map<NaturalNote, Accidental>;
        duration: Fraction;
    };
    currentTimeSignature: Fraction;
    environment: PieceEnvironment;
    inCadenza: boolean;
    relativePitch: FullPitch;

    GetPitchAccidental(pitch: NaturalNote): Accidental;
}

function ParseNotes(noteLanguageParser: NoteLanguageParser, notes: string, state: EvaluationState, timeScale: Fraction)
{
    const split = notes.trim().split(/[ \n]+/);

    function* tokenize()
    {
        for(let i = 0; i < split.length;)
        {
            const element = split[i++]!;
            if(element.startsWith("<"))
            {
                const parts = [element];

                do
                    parts.push(split[i]!);
                while(!split[i++]?.includes(">"));

                yield parts.join(" ");
            }
            else
                yield element;
        }
    }

    const result: NoteOrRest[] = [];
    const tokens = tokenize();
    for (const element of tokens)
    {
        switch(element)
        {
            case "|":
                if(state.currentMeasure.duration.Eval() !== 0)
                    throw new Error("Measure validation '|' failed. Measure is underfilled: " + state.currentMeasure.duration.ToString());
                continue;
        }

        let changesMeasureDuration = true;
        const restMatch = element.match(/^r([0-9]+\.*)?$/);
        if(restMatch !== null)
        {
            const durationPart = restMatch[1];
            if(durationPart !== undefined)
                state.currentDuration = ParseLilyPondDuration(durationPart);
            result.push({
                duration: state.currentDuration
            });
        }
        else if(element.startsWith("<"))
        {
            const parsed = noteLanguageParser.ParseChordVoicing(element);
            if(parsed.duration !== null)
                state.currentDuration = parsed.duration;

            const voicing: ChordVoicing = {
                duration: state.currentDuration,
                pitches: []
            };

            let relativePitch = state.relativePitch;
            for (const parsedPitch of parsed.pitches)
            {
                const acc = parsedPitch.accidental ?? state.GetPitchAccidental(parsedPitch.naturalPitch);
                const octavePitch: OctavePitch = {
                    accidental: acc,
                    baseNote: parsedPitch.naturalPitch
                };
                const resolved = ResolveClosestOctave(octavePitch, relativePitch);
                resolved.octave += parsedPitch.octaveDerivation;

                voicing.pitches.push(resolved);
                relativePitch = resolved;
                state.currentMeasure.accidentals.set(resolved.baseNote, resolved.accidental);
            }

            state.relativePitch = voicing.pitches[0]!;
            result.push(voicing);
        }
        else
        {
            const parsed = noteLanguageParser.ParseNote(element);
            if(parsed.duration !== null)
                state.currentDuration = parsed.duration;

            const acc = parsed.accidental ?? state.GetPitchAccidental(parsed.naturalPitch);
            const resolved = ResolveClosestOctave({ accidental: acc, baseNote: parsed.naturalPitch }, state.relativePitch);
            resolved.octave += parsed.octaveDerivation;
            const createdNote: Note = {
                ...resolved,
                duration: state.currentDuration,
                flags: parsed.flags,
            };
            result.push(createdNote);

            state.relativePitch = createdNote;
            if(state.inCadenza || createdNote.flags.Contains(NoteFlag.Acciaccatura))
                changesMeasureDuration = false;
            state.currentMeasure.accidentals.set(createdNote.baseNote, createdNote.accidental);
        }

        if(changesMeasureDuration)
        {
            const delta = new Fraction(state.currentDuration.num * timeScale.num, state.currentDuration.den * timeScale.den); //TODO: implement multiply

            state.currentMeasure.duration = state.currentMeasure.duration.Add(delta);
            if(state.currentMeasure.duration.Equals(state.currentTimeSignature))
            {
                state.currentMeasure.accidentals = new Map();
                state.currentMeasure.duration = new Fraction(0, 1);
            }
            else if(state.currentMeasure.duration.IsGreaterThan(state.currentTimeSignature))
                throw new Error("Measure overfilled: " + state.currentMeasure.duration.ToString());
        }
    }

    return result;
}

function EvaluateEvent(event: OAMDB_MusicalScore_Event, context: EvaluationContext, state: EvaluationState): MusicEvent | undefined
{
    switch(event.type)
    {
        case OAMDB_MusicalScore_EventType.Alternative:
        {
            const alts = [];

            for (const x of event.alternatives)
            {
                alts.push({
                    events: EvaluateEvents(x.events, context, state)
                });
            }

            return {
                type: MusicEventType.Alternative,
                alternative: alts
            };
        }

        case OAMDB_MusicalScore_EventType.Cadenza:
        {
            state.inCadenza = true;
            const events = EvaluateEvents(event.events, context, state);
            state.inCadenza = false;

            return {
                type: MusicEventType.Cadenza,
                events
            };
        }

        case OAMDB_MusicalScore_EventType.Music:
            {
                const parsed = ParseNotes(context.melodyParser, event.notes, state, new Fraction(1, 1));

                if(event.chords !== undefined)
                {
                    if(context.chordLanguage === undefined)
                        throw new Error("No chord language is defined!");

                    const result = ParseLilyPondChords(event.chords, context.chordLanguage, state.currentDurationChords);
                    state.currentDurationChords = result.currentDuration;

                    return {
                        type: MusicEventType.NotesOrRests,
                        chords: result.result,
                        notesOrRests: parsed
                    };
                }

                return {
                    type: MusicEventType.NotesOrRests,
                    notesOrRests: parsed
                };
            }

        case OAMDB_MusicalScore_EventType.Pickup:
            return {
                type: MusicEventType.Pickup,
                events: EvaluateEvents(event.events, context, state)
            };

        case OAMDB_MusicalScore_EventType.Repeat:
            return {
                type: MusicEventType.Repeat,
                nestedEvents: EvaluateEvents(event.music, context, state)
            };

        case OAMDB_MusicalScore_EventType.TextMarkup:
            return {
                type: MusicEventType.TextMarkup,
                drawBox: false,
                italics: event.italics,
                text: event.text
            };

        case OAMDB_MusicalScore_EventType.Tuplet:
        {
            const parsed = ParseNotes(context.melodyParser, event.notes, state, new Fraction(event.ratioDenominator, event.ratioNumerator));
            return {
                type: MusicEventType.Tuplet,
                notesOrRests: parsed,
                ratioDenominator: event.ratioDenominator,
                ratioNumerator: event.ratioNumerator
            };
        }

        case OAMDB_MusicalScore_EventType.UpdateMaqam:
        {
            const maqam = state.environment.maqamat[event.maqamId]!;
            const rootJins = state.environment.ajnas[maqam.rootJinsId]!;
            const branchingJins = state.environment.ajnas[maqam.branchingAjnas[0]!]!;
            const maqamIntervals = GetMaqamIntervals(maqam, rootJins, branchingJins);
            const pitch = ParseLilypondPitch(event.octavePitch, "english");
            const pitches = ResolveScalePitches(pitch, maqamIntervals);

            state.currentMaqam = new Map();

            for (const pitch of pitches)
                state.currentMaqam.set(pitch.baseNote, pitch.accidental);

            return {
                type: MusicEventType.UpdateMaqam,
                pitch,
                maqamId: event.maqamId
            };
        }
        case OAMDB_MusicalScore_EventType.UpdateRelativePitch:
            {
                const pitch = ParseLilypondPitch(event.pitch.substring(0, event.pitch.length - 1), "english");
                state.relativePitch = {
                    accidental: pitch.accidental,
                    baseNote: pitch.baseNote,
                    octave: parseInt(event.pitch[event.pitch.length - 1]!)
                };
            }
            return undefined;

        case OAMDB_MusicalScore_EventType.UpdateRhythm:
            return {
                type: MusicEventType.UpdateRhythm,
                rhythmId: event.rhythmId,
            };

        case OAMDB_MusicalScore_EventType.UpdateTempo:
            return {
                type: MusicEventType.UpdateTempo,
                tempo: event.tempo,
                duration: ParseLilyPondDuration(event.durationValue),
            };

        case OAMDB_MusicalScore_EventType.UpdateTimeSignature:
            state.currentTimeSignature = new Fraction(event.numerator, event.denominator);
            state.currentTimeSignature = state.currentTimeSignature.Scale(1); //TODO: because the new fraction does not reduce, the equals does not work any,ore
            return {
                type: MusicEventType.UpdateTimeSignature,
                num: event.numerator,
                den: event.denominator
            };
    }
}

function EvaluateEvents(events: OAMDB_MusicalScore_Event[], context: EvaluationContext, state: EvaluationState)
{
    const parts = events.Values().Map(x => EvaluateEvent(x, context, state)).NotUndefined().ToArray();
    return parts;
}

function CreateNoteLanguageParser(language: OAMDB_MusicalScore_NoteLanguage): NoteLanguageParser
{
    switch(language)
    {
        case "arabic":
            return new ArabicNoteLanguageParser;
        case "lilypond-english":
        case "lilypond-italian":
            return {
                ParseChordVoicing(element) {
                    throw new Error("Method not implemented.");
                },
                ParseNote: ParseLilyPondNote.bind(undefined, (language === "lilypond-english") ? "english" : "italian")
            };
    }
}

function CreateEvaluationContext(section: OAMDB_MusicalPerformance_Section): EvaluationContext
{
    return {
        chordLanguage: (section.chordLanguage === "lilypond-english") ? "english" : "italian",
        melodyParser: CreateNoteLanguageParser(section.melodyLanguage),
    };
}

async function EvaluateSections(sheetMusic: OAMDB_MusicalPerformance_Document, state: EvaluationState)
{
    const result: Section[] = [];
    for (const section of sheetMusic.sections)
    {
        result.push({
            events: await EvaluateEvents(section.events, CreateEvaluationContext(section), state)
        });
    }

    return result;
}

//TODO: this should move to builder
export async function EvaluateSheetMusic(sheetMusic: OAMDB_MusicalPerformance_Document, meta: PieceMetaInformation, environment: PieceEnvironment): Promise<Score>
{
    const state: EvaluationState = {
        currentDuration: new Fraction(1, 4),
        currentDurationChords: new Fraction(1, 4),
        currentMaqam: new Map(),
        currentMeasure: {
            accidentals: new Map(),
            duration: new Fraction(0, 1)
        },
        currentTimeSignature: new Fraction(4, 4),
        environment,
        inCadenza: false,
        relativePitch: {
            accidental: Accidental.Natural,
            baseNote: NaturalNote.C,
            octave: 4
        },

        GetPitchAccidental(pitch)
        {
            return this.currentMeasure.accidentals.get(pitch) ?? this.currentMaqam.get(pitch) ?? Accidental.Natural;
        },
    };

    return {
        layout: sheetMusic.layout,
        meta,
        sections: await EvaluateSections(sheetMusic, state),
        sectionSequence: sheetMusic.sectionsSequence,
    };
}