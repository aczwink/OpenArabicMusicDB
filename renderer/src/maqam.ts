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

import { Fraction } from "@aczwink/acts-util-core";
import { Interval, OctavePitch, OpenArabicMusicDBJins, OpenArabicMusicDBMaqam } from "@aczwink/openarabicmusicdb-domain";
import { Accidental, NaturalNote } from "@aczwink/openarabicmusicdb-domain/dist/OctavePitch";

function AccidentalToFraction(accidental: Accidental): Fraction
{
    switch(accidental)
    {
        case Accidental.DoubleFlat:
            return new Fraction(-1, 1);
        case Accidental.ThreeQuarterFlat:
            return new Fraction(-3, 4);
        case Accidental.Flat:
            return new Fraction(-1, 2);
        case Accidental.HalfFlat:
            return new Fraction(-1, 4);
        case Accidental.Natural:
            return new Fraction(0, 1);
        case Accidental.HalfSharp:
            return new Fraction(1, 4);
        case Accidental.Sharp:
            return new Fraction(1, 2);
    }
}

function NumericIntervalToAccidental(fraction: Fraction): Accidental
{
    const v = fraction.num * 4 / fraction.den;
    switch(v)
    {
        case -4:
            return Accidental.DoubleFlat;
        case -3:
            return Accidental.ThreeQuarterFlat;
        case -2:
            return Accidental.Flat;
        case -1:
            return Accidental.HalfFlat;
        case 0:
            return Accidental.Natural;
        case 1:
            return Accidental.HalfSharp;
        case 2:
            return Accidental.Sharp;
        default:
            throw new Error("Interval can't be mapped to accidental:" + fraction.ToString())
    }
}

function ResolveNextPitch(pitch: OctavePitch, interval: Interval): OctavePitch
{
    const step = (pitch.baseNote === NaturalNote.E) || (pitch.baseNote === NaturalNote.B) ? new Fraction(1, 2) : new Fraction(1, 1);
    const i = ToNumericInterval(interval);
    const own = AccidentalToFraction(pitch.accidental);

    return {
        accidental: NumericIntervalToAccidental(i.Subtract(step).Add(own)),
        baseNote: (pitch.baseNote === NaturalNote.G) ? NaturalNote.A : (pitch.baseNote + 1)
    };
}

function ToNumericInterval(interval: Interval)
{
    switch(interval)
    {
        case Interval.OneAndAHalfTones:
            return new Fraction(3, 2);
        case Interval.SemiTone:
            return new Fraction(1, 2);
        case Interval.ThreeQuarters:
            return new Fraction(3, 4);
        case Interval.Tone:
            return new Fraction(1, 1);
    }
}

export function ExtendScale(intervals: Interval[], extension: number)
{
    return intervals.concat(intervals.slice(0, extension));
}

export function GetMaqamIntervals(maqam: OpenArabicMusicDBMaqam, rootJins: OpenArabicMusicDBJins, branchingJins: OpenArabicMusicDBJins)
{
    switch(maqam.dominant)
    {
        case 3:
        case 4:
            return rootJins.intervals.concat(branchingJins.intervals).concat(maqam.additionalIntervals);
        case 5:
            return rootJins.intervals.concat(maqam.additionalIntervals).concat(branchingJins.intervals);
        case 34: //special for maqam saba. Dominant is on 3 but saba jins spans until 4
            return rootJins.intervals.concat(branchingJins.intervals.slice(1)).concat(maqam.additionalIntervals);
        default:
            throw new Error("Dominant not handled: " + maqam.dominant);
    }
}

export function ResolveScalePitches(basePitch: OctavePitch, scaleIntervals: Interval[])
{
    let last = basePitch;
    return [basePitch].concat(scaleIntervals.map(interval => {
        const next = ResolveNextPitch(last, interval);
        last = next;
        return next;
    }));
}