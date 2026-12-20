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
import { Accidental, NaturalNote, OctavePitch } from "@aczwink/openarabicmusicdb-domain/dist/OctavePitch";
import { MultiVoiceSingleSectionScore, MusicEvent } from "../model/score";
import { ProcessEventsAndGenCode } from "./events-processing";
import { GenerateLilyPondLyricsCode } from "./lyrics";
import { GenerateCodeForChord, GenerateCodeForNote } from "./notes-to-string";
import { CreateRests } from "./rest-filling";
import { WrapInTranspose } from "./transposition";
import { ComputeDurationOfEvent } from "./duration";
import { Fraction, ObjectExtensions } from "@aczwink/acts-util-core";
import { PieceEnvironment } from "../oamdb_evaluate";
import { OpenArabicMusicDBMaqam } from "@aczwink/openarabicmusicdb-domain";
import { GetMaqamIntervals, ResolveScalePitches } from "../maqam";
import { MaqamIdToLilyPond } from "./maqam";
import { GenerateLilyPondDocumentCode } from "./document";

interface RealizationOptions
{
    env: PieceEnvironment;
    unfoldRepeats: boolean;
}

async function GenerateAccompanimentCode(events: MusicEvent[], targetPitch: OctavePitch, state: RealizationOptions)
{
    const chords = await GenerateChordModeCode(events, targetPitch, state);

    return {
        data: `\\chordmode {
            \\set chordChanges = ##t ${chords} }
        `,
        name: "accStaff",
        type: "ChordNames",
    };
}

async function GenerateChordModeCode(events: MusicEvent[], targetPitch: OctavePitch, state: RealizationOptions): Promise<string>
{
    const code = await ProcessEventsAndGenCode(events, {
        options: state,
        state: {
            timeSignature: new Fraction(4, 4)
        },

        RenderNotes: event => {
            if(event.chords === undefined)
            {
                const duration = ComputeDurationOfEvent(event);
                return CreateRests(duration);
            }
            return event.chords.map(GenerateCodeForChord).join(" ");
        },
    });
    return WrapInTranspose(code, events, targetPitch);
}

async function GenerateMelodyCode(events: MusicEvent[], targetPitch: OctavePitch, state: RealizationOptions)
{
    const code = await ProcessEventsAndGenCode(events, {
        options: state,
        state: {
            timeSignature: new Fraction(4, 4)
        },

        RenderNotes: event => event.notesOrRests.map(GenerateCodeForNote).join(" ")
    });
    const transposed = WrapInTranspose(code, events, targetPitch);
    return `
        \\set Staff.extraNatural = ##f
        ${transposed}
    `;
}

function GenerateMaqamCode(maqam: OpenArabicMusicDBMaqam, env: PieceEnvironment)
{
    function MapInterval(accidental: Accidental)
    {
        switch(accidental)
        {
            case Accidental.ThreeQuarterFlat:
                return "THREE-Q-FLAT";
            case Accidental.Flat:
                return "FLAT";
            case Accidental.HalfFlat:
                return "SEMI-FLAT";
            case Accidental.Natural:
                return "NATURAL";
            case Accidental.HalfSharp:
                return "SEMI-SHARP";
            case Accidental.Sharp:
                return "SHARP";
        }
    }

    const rootJins = env.ajnas[maqam.rootJinsId]!;
    const branchingJins = env.ajnas[maqam.branchingAjnas[0]!]!;

    const intervals = GetMaqamIntervals(maqam, rootJins, branchingJins);
    const pitches = ResolveScalePitches({ accidental: Accidental.Natural, baseNote: NaturalNote.C }, intervals); //lilypond always wants scales as accidental changes with the scale based on C
   
    const entries = [];
    for (const pitch of pitches)
    {
        const mapped = MapInterval(pitch.accidental);
        entries.push("\t(" + entries.length + " . ," + mapped + ")");
    }
    
    return MaqamIdToLilyPond(maqam.id) + " = #`(\n" + entries.join("\n") + "\n)";
}

export async function GenerateLilyPondCodeFromSheetMusic(data: MultiVoiceSingleSectionScore, targetPitch: OctavePitch, state: RealizationOptions)
{
    const fontSize = data.layout.globalStaffSize;

    const maqamat = ObjectExtensions.Values(state.env.maqamat).NotUndefined().Map(x => GenerateMaqamCode(x, state.env)).Join("\n");

    const staffs = [];
    let staffCounter = 0;
    const staffCounterRename = ['A', 'B'];
    for (const voice of data.voices)
    {
        if(voice.isChordNamesVoice)
        {
            const acc = await GenerateAccompanimentCode(voice.events, targetPitch, state);
            staffs.push(acc);
        }
        else
        {
            const melody = await GenerateMelodyCode(voice.events, targetPitch, state);
            staffs.push({
                data: "{ " + melody + " }",
                name: "melodyStaff" + staffCounterRename[staffCounter],
                type: "Staff"
            });
        }
        staffCounter++;
    }
    const stavesDefs = staffs.map( x => x.name + " = " + x.data).join("\n");
    const stavesNews = staffs.map( x => "\\new " + x.type + " \\" + x.name).join("\n");

    const lyricsCode = data.layout.includeLyrics ? GenerateLilyPondLyricsCode(data.meta.lyrics, data.layout.useTwoColumnsForLyrics) : "";

    const bodyCode = `
\\language "english"
${maqamat}
${stavesDefs}

\\score {
<<
${stavesNews}
>>
\\layout { }
\\midi { }
}

${lyricsCode}
`;

    return GenerateLilyPondDocumentCode({
        bodyCode,
        composerName: data.meta.composerName,
        fontSize,
        title: data.meta.title
    });
}