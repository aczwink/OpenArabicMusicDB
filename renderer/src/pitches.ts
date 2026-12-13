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

import { OctavePitch } from "@aczwink/openarabicmusicdb-domain";
import { ComputeIntervalBetween24TET } from "./24TET";
import { FullPitch } from "./model/FullPitch";

export function ResolveClosestOctave(pitch: OctavePitch, relativeNote: FullPitch)
{
    const notes: FullPitch[] = [
        {
            ...pitch,
            octave: relativeNote.octave
        },
        {
            ...pitch,
            octave: relativeNote.octave + 1
        },
        {
            ...pitch,
            octave: relativeNote.octave - 1,
        }
    ];

    let best_d = Number.MAX_SAFE_INTEGER;
    let best = notes[0]!;

    for (const octaveNote of notes)
    {
        const real_d = ComputeIntervalBetween24TET(octaveNote, relativeNote);
        const d = Math.abs(real_d);
        if(d < best_d)
        {
            best_d = d;
            best = octaveNote;
        }
    }

    return best;
}