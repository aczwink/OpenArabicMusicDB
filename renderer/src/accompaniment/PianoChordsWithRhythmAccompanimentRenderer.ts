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

import { OAMDB_RhythmDefinition, OAMDB_RhythmDefinition_Note, OctavePitch } from "@aczwink/openarabicmusicdb-domain";
import { ChordType, TimedChord } from "../model/Chord";
import { MusicEvent, MusicEventType } from "../model/score";
import { EvaluationEnvironment } from "../oamdb_evaluate";
import { NoteOrRest } from "../model/Note";
import { Fraction } from "@aczwink/acts-util-core";
import { ExtendScale, GetMaqamIntervals, ResolveScalePitches } from "../maqam";
import { FullPitch } from "../model/FullPitch";
import { ComputeIntervalBetween24TET } from "../24TET";
import { ResolveClosestOctave } from "../pitches";

export class PianoChordsWithRhythmAccompanimentRenderer
{
    constructor(private env: EvaluationEnvironment)
    {
        this.currentRhythmDuration = new Fraction(0, 1);
        this.lastRoot = null;
        this.maqamPitches = [];
        this.rhythm = null;
    }
    
    public Generate(events: MusicEvent[])
    {
        return this.ProcessEvents(events);
    }

    //Private methods
    private FindNextRhythmNote()
    {
        if(this.rhythm === null)
            throw new Error("No rhythm defined");

        let offset = new Fraction(0, 1);
        for (const note of this.rhythm)
        {
            if(offset.Eval() >= this.currentRhythmDuration.Eval()) //TODO: want is greater than
                return note;

            offset = offset.Add(this.MapRhythmDuration(note.duration));
        }

        this.currentRhythmDuration = new Fraction(0, 1);
        return this.rhythm[0]!;
    }

    private FlattenRhythm(rhythm: OAMDB_RhythmDefinition): OAMDB_RhythmDefinition_Note[]
    {
        //TODO: fix me
        if(Array.isArray(rhythm))
        {
            const r = rhythm as any[];
            const res = r.Values().Map(this.FlattenRhythm.bind(this)).ToArray() as any;
            return res[0];
        }
        else if("partitions" in rhythm)
        {
            const r = rhythm.partitions as unknown as any[];
            return r.Values().Map(x => x.Values()).Flatten().ToArray() as any;
        }

        console.log(rhythm);
        throw new Error("asd");
    }

    private GenerateChordVoicing(chord: TimedChord): FullPitch[]
    {
        const baseIdx = this.maqamPitches.findIndex(x => x.baseNote === chord.root.baseNote);
        const pitches = this.PitchesFromChord(chord.type, this.maqamPitches.slice(baseIdx));

        const root: FullPitch = {
            ...pitches.shift()!,
            octave: (this.lastRoot?.octave ?? 2)
        };

        let last = root;
        const result = [];
        for (const pitch of pitches)
        {
            const next: FullPitch = {
                ...pitch,
                octave: last.octave
            };
            const d = ComputeIntervalBetween24TET(last, next);
            if(d < 0)
                next.octave++;
            result.push(next);
            last = next;
        }

        return result;
    }

    private MapRhythmDuration(duration: 8): Fraction
    {
        switch(duration)
        {
            case 8:
                return new Fraction(1, 8);
        }
    }

    private MapRhythmNote(chord: TimedChord, note: OAMDB_RhythmDefinition_Note): NoteOrRest
    {
        const duration = this.MapRhythmDuration(note.duration);

        switch(note.note)
        {
            case "dom":
            {
                if(this.lastRoot === null)
                {
                    this.lastRoot = {
                        ...chord.root,
                        octave: 2,
                    };
                }
                else
                {
                    const pitch = ResolveClosestOctave(chord.root, this.lastRoot);
                    this.lastRoot = pitch;
                }

                return {
                    ...this.lastRoot,
                    duration,
                    flags: []
                };
            }
            case "rest":
                return {
                    duration,
                };
            case "tak":
                const resolved = this.GenerateChordVoicing(chord);
                return {
                    duration,
                    pitches: resolved,
                };
        }
    }

    private PitchesFromChord(chord: ChordType, pitches: OctavePitch[]): OctavePitch[]
    {
        switch(chord)
        {
            case ChordType.AugmentedTriad:
            case ChordType.DiminishedTriad:
            case ChordType.MajorTriad:
            case ChordType.MinorTriad:
                return [pitches[0]!, pitches[2]!, pitches[4]!];
            case ChordType.DominantSeventh:
            case ChordType.MajorSeventh:
            case ChordType.MinorSeventh:
                return [pitches[0]!, pitches[2]!, pitches[4]!, pitches[6]!];
            case ChordType.PowerChord:
                return [pitches[0]!, pitches[4]!, pitches[0]!];
            case ChordType.MajorAddFlatNine:
                return [pitches[0]!, pitches[2]!, pitches[4]!, pitches[1]!];
            case ChordType.Suspended2nd:
                return [pitches[0]!, pitches[1]!, pitches[4]!];
        }
    }

    private ProcessChord(chord: TimedChord): NoteOrRest[]
    {
        const result = [];

        let remainingDuration = chord.duration;
        while(remainingDuration.Eval() > 0)
        {
            const nextRhythmNote = this.FindNextRhythmNote();
            const noteDuration = this.MapRhythmDuration(nextRhythmNote.duration);

            const mapped = this.MapRhythmNote(chord, nextRhythmNote);
            result.push(mapped);

            remainingDuration = remainingDuration.Subtract(noteDuration);
            this.currentRhythmDuration = this.currentRhythmDuration.Add(noteDuration);
        }

        return result;
    }

    private ProcessChords(chords: TimedChord[]): MusicEvent
    {
        return {
            type: MusicEventType.NotesOrRests,
            notesOrRests: chords.Values().Map(this.ProcessChord.bind(this)).Map(x => x.Values()).Flatten().ToArray()
        };
    }

    private async ProcessEvent(event: MusicEvent): Promise<MusicEvent>
    {
        switch(event.type)
        {
            case MusicEventType.NotesOrRests:
                if(event.chords)
                    return this.ProcessChords(event.chords);
                return {
                    type: MusicEventType.NotesOrRests,
                    notesOrRests: event.notesOrRests
                };
            case MusicEventType.Repeat:
                return {
                    type: MusicEventType.Repeat,
                    nestedEvents: await this.ProcessEvents(event.nestedEvents)
                };
            case MusicEventType.SegnoRepeat:
                return {
                    type: MusicEventType.SegnoRepeat,
                    fineAfterRepeat: event.fineAfterRepeat,
                    followingEvents: await this.ProcessEvents(event.followingEvents),
                    repeatedEvents: await this.ProcessEvents(event.repeatedEvents),
                };
            case MusicEventType.UpdateMaqam:
            {
                const maqam = await this.env.lookupMaqam(event.maqamId);
                const rootJins = await this.env.lookupJins(maqam.rootJinsId);
                const branchingJins = await this.env.lookupJins(maqam.branchingAjnas[0]!);
                const maqamIntervals = GetMaqamIntervals(maqam, rootJins, branchingJins);
                this.maqamPitches = ResolveScalePitches(event.pitch, ExtendScale(maqamIntervals, 4));

                return event;
            }
            case MusicEventType.UpdateRhythm:
            {
                const rhythm = await this.env.lookupRhythm(event.rhythmId);
                if(rhythm === undefined)
                    throw new Error("Rhythm has no definition: " + event.rhythmId);
                this.rhythm = this.FlattenRhythm(rhythm);

                return event;
            }
            case MusicEventType.UpdateTempo:
            case MusicEventType.UpdateTimeSignature:
                return event;
        }
        console.log(event);
        throw new Error("Method not implemented.");
    }

    private async ProcessEvents(events: MusicEvent[])
    {
        const result = [];
        for (const event of events)
        {
            const mapped = await this.ProcessEvent(event);
            result.push(mapped);
            
        }
        return result;
    }

    //State
    private currentRhythmDuration: Fraction;
    private lastRoot: FullPitch | null;
    private maqamPitches: OctavePitch[];
    private rhythm: OAMDB_RhythmDefinition_Note[] | null;
}