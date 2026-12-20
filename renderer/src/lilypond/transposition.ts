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
import { MusicEvent, MusicEventType } from "../model/score";
import { ToLilypondNote } from "./notes";
import { FullPitch } from "../model/FullPitch";
import { ComputeIntervalBetween24TET } from "../24TET";

function ComputeTranspositionDirection(sourcePitch: OctavePitch, targetPitch: OctavePitch)
{
    const s: FullPitch = { octave: 4, ...sourcePitch };
    const t1: FullPitch = { octave: 4, ...targetPitch };
    const t2: FullPitch = { octave: 5, ...targetPitch };

    const d1 = Math.abs(ComputeIntervalBetween24TET(t1, s));
    const d2 = Math.abs(ComputeIntervalBetween24TET(t2, s));

    if(d1 === 0)
        return 0;

    if(d1 < d2)
        return -1;
    return 0;
}

function FindBaseKey(event: MusicEvent | MusicEvent[]): OctavePitch | undefined
{
    if(Array.isArray(event))
    {
        for (const e of event)
        {
            const base = FindBaseKey(e);
            if(base !== undefined)
                return base;
        }
        return undefined;
    }

    switch(event.type)
    {
        case MusicEventType.Repeat:
            return FindBaseKey(event.nestedEvents);
        case MusicEventType.UpdateMaqam:
            return event.pitch;
        case MusicEventType.TextMarkup:
        case MusicEventType.UpdateTimeSignature:
            return undefined;
    }

    console.log(event);
    throw new Error("fixme");
}

function FindFirstNote(event: MusicEvent | MusicEvent[]): FullPitch | undefined
{
    if(Array.isArray(event))
    {
        for (const e of event)
        {
            const result = FindFirstNote(e);
            if(result !== undefined)
                return result;
        }
        return undefined;
    }

    switch(event.type)
    {
        case MusicEventType.Alternative:
            for (const alt of event.alternative)
            {
                const result = FindFirstNote(alt.events);
                if(result !== undefined)
                    return result;
            }
            break;
        case MusicEventType.Cadenza:
        case MusicEventType.Pickup:
            return FindFirstNote(event.events);
        case MusicEventType.NotesOrRests:
            return event.notesOrRests.find(x => "octave" in x);
        case MusicEventType.Repeat:
            return FindFirstNote(event.nestedEvents);

        case MusicEventType.LineBreak:
        case MusicEventType.TextMarkup:
        case MusicEventType.Tuplet:
        case MusicEventType.UpdateMaqam:
        case MusicEventType.UpdateRhythm:
        case MusicEventType.UpdateTempo:
        case MusicEventType.UpdateTimeSignature:
            break;
        default:
            console.log(event);
            throw new Error("fixme");
    }
}

function GetOctaveMarker(octave: number)
{
    switch(octave)
    {
        case 2:
            return ",";
        case 3:
            return "";
        case 4:
            return "'";
        case 5:
            return "''";
    }
    throw new Error("GetOctaveMarker" + octave);
}

export function WrapInTranspose(lilyPondCode: string, events: MusicEvent[], targetPitch: OctavePitch)
{
    const baseKey = FindBaseKey(events) ?? { accidental: Accidental.Natural, baseNote: NaturalNote.C };
    const direction = ComputeTranspositionDirection(baseKey, targetPitch);
    const first = FindFirstNote(events);
    const firstOctave = first?.octave ?? 4;

    const sourceOctaveMarker = GetOctaveMarker(firstOctave);
    const base = ToLilypondNote(baseKey, "english");
    const target = ToLilypondNote(targetPitch, "english");
    const targetOctaveMarker = GetOctaveMarker(firstOctave + direction);
    return `\\transpose ${base}${sourceOctaveMarker} ${target}${targetOctaveMarker} { ${lilyPondCode} }`;
}