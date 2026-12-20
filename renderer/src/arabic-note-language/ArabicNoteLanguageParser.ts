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

import { Accidental, NaturalNote } from "@aczwink/openarabicmusicdb-domain/dist/OctavePitch";
import { ChordVoicingParsingResult, NoteLanguageParser, NoteParsingResult } from "../model/NoteLanguageParser";
import { ParseLilyPondDuration } from "../lilypond/parsing";
import { NoteFlag } from "../model/Note";

export class ArabicNoteLanguageParser implements NoteLanguageParser
{
    public ParseChordVoicing(chordVoicing: string): ChordVoicingParsingResult
    {
        const pitchEndIndex = chordVoicing.indexOf('>');
        const boundedPitchEndIndex = (pitchEndIndex === -1) ? (chordVoicing.length - 1) : pitchEndIndex;

        const pitches = chordVoicing.substring(1, boundedPitchEndIndex).split(/[ ]+/);
        const rest = chordVoicing.substring(boundedPitchEndIndex + 1);

        const chordPitches = [];
        for (const pitch of pitches)
        {
            const parsed = this.ParsePitch(pitch);
            chordPitches.push({
                accidental: parsed.accidental,
                naturalPitch: parsed.pitch,
                octaveDerivation: parsed.octaveDiff
            });
        }

        const result2 = this.ParseDuration(rest);

        return {
            duration: (result2.duration === null) ? null : ParseLilyPondDuration(result2.duration),
            pitches: chordPitches
        };
    }

    public ParseNote(note: string): NoteParsingResult
    {
        const parsed = this.ParsePitch(note);
        let rest = note.substring(parsed.consumed);

        const result2 = this.ParseDuration(rest);
        rest = rest.substring(result2.consumed);

        const flags = this.ParseFlags(rest);

        return {
            accidental: parsed.accidental,
            duration: (result2.duration === null) ? null : ParseLilyPondDuration(result2.duration),
            flags,
            naturalPitch: parsed.pitch,
            octaveDerivation: parsed.octaveDiff,
        };
    }

    //Private methods
    private ParseAccidental(input: string)
    {
        const two = input.substring(0, 2);
        switch(two)
        {
            case "nb":
                return {
                    accidental: Accidental.HalfFlat,
                    consumed: 2
                };
        }

        const one = input.substring(0, 1);
        switch(one)
        {
            case "b":
                return {
                    accidental: Accidental.Flat,
                    consumed: 1
                };
            case "d":
                return {
                    accidental: Accidental.Sharp,
                    consumed: 1
                };
            case "n":
                return {
                    accidental: Accidental.Natural,
                    consumed: 1
                };
        }

        return {
            accidental: null,
            consumed: 0
        };
    }

    private ParseDuration(input: string)
    {
        let consumed = 0;
        let duration = "";

        while(input.length > 0)
        {
            const c = input.charAt(0);
            const cc = input.charCodeAt(0);
            const startsWithDigit = cc >= 48 && cc <= 57;

            const isPartOfDuration = startsWithDigit || (c === ".");
            if(!isPartOfDuration)
                break;

            duration += c;
            consumed++;
            input = input.substring(1);
        }

        return {
            duration: (consumed === 0) ? null : duration,
            consumed
        };
    }

    private ParseFlag(flag: string)
    {
        switch(flag)
        {
            case "(":
                return NoteFlag.StartSlur;
            case "[":
                return NoteFlag.StartBeam;
            case ")":
                return NoteFlag.EndSlur;
            case "]":
                return NoteFlag.EndBeam;
            case "!":
                return NoteFlag.ForcedAccidental;
            case "?":
                return NoteFlag.CautionaryAccidental;
            case "acciaccatura":
                return NoteFlag.Acciaccatura;
            case "fermata":
                return NoteFlag.Fermata;
            case "reverseturn":
                return NoteFlag.ReverseTurn;
            default:
                throw new Error("Method not implemented5: " + flag);
        }
    }

    private ParseFlags(input: string)
    {
        if(input.length > 0)
        {
            const parts = input.substring(1).split(":");

            return parts.map(this.ParseFlag.bind(this));
        }

        return [];
    }

    private ParseOctaveMarker(input: string)
    {
        let consumed = 0;
        let octaveDiff = 0;

        while(input.length > 0)
        {
            const c = input.charAt(0);

            if(c === "'")
                octaveDiff++;
            else if(c === ",")
                octaveDiff--;
            else
                break;
            
            consumed++;
            input = input.substring(1);
        }

        return {
            consumed,
            octaveDiff,
        };
    }

    private ParseOctavePitch(note: string)
    {
        const three = note.substring(0, 3);
        switch(three)
        {
            case "sol":
                return {
                    pitch: NaturalNote.G,
                    consumed: 3
                };
        }

        const two = note.substring(0, 2);
        switch(two)
        {
            case "do":
                return {
                    pitch: NaturalNote.C,
                    consumed: 2
                };
            case "fa":
                return {
                    pitch: NaturalNote.F,
                    consumed: 2
                };
            case "la":
                return {
                    pitch: NaturalNote.A,
                    consumed: 2
                };
            case "mi":
                return {
                    pitch: NaturalNote.E,
                    consumed: 2
                };
            case "re":
                return {
                    pitch: NaturalNote.D,
                    consumed: 2
                };
            case "si":
                return {
                    pitch: NaturalNote.B,
                    consumed: 2
                };
        }
        throw new Error("Method not implemented3: " + note);
    }

    private ParsePitch(input: string)
    {
        const result = this.ParseOctavePitch(input);
        let rest = input.substring(result.consumed);

        const result2 = this.ParseAccidental(rest);
        rest = rest.substring(result2.consumed);
        
        const result3 = this.ParseOctaveMarker(rest);

        return {
            accidental: result2.accidental,
            consumed: result.consumed + result2.consumed + result3.consumed,
            octaveDiff: result3.octaveDiff,
            pitch: result.pitch,
        };
    }
}