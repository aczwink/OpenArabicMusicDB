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
import { MusicEvent, MusicEventType } from "../model/score";
import { NoteFlag, NoteOrRest } from "../model/Note";

function AffectsDuration(nr: NoteOrRest)
{
    if("octave" in nr)
    {
        return !nr.flags.Contains(NoteFlag.Acciaccatura);
    }
    return true;
}

function ComputeDurationOfEventImpl(event: MusicEvent, timeScale: Fraction): Fraction
{
    switch(event.type)
    {
        case MusicEventType.NotesOrRests:
            const unscaled = event.notesOrRests.Values().Filter(AffectsDuration).Map(x => x.duration).Accumulate( (a, b) => a.Add(b) );
            const scaled = new Fraction(unscaled.num * timeScale.num, unscaled.den * timeScale.den); //TODO: implement multiply
            return scaled;
        case MusicEventType.Repeat:
            const inner = ComputeDurationOfEventsImpl(event.nestedEvents, timeScale);
            return inner.Scale(2);
        case MusicEventType.Tuplet:
            return ComputeDurationOfEventsImpl([{ type: MusicEventType.NotesOrRests, notesOrRests: event.notesOrRests }], new Fraction(event.ratioDenominator, event.ratioNumerator));
    }

    return new Fraction(0, 1);
}

export function ComputeDurationOfEvent(event: MusicEvent)
{
    return ComputeDurationOfEventImpl(event, new Fraction(1, 1));
}

export function ComputeDurationOfEventsImpl(events: MusicEvent[], timeScale: Fraction)
{
    return events.Values().Map(x => ComputeDurationOfEventImpl(x, timeScale)).Accumulate( (a, b) => a.Add(b) );
}

export function ComputeDurationOfEvents(events: MusicEvent[])
{
    return ComputeDurationOfEventsImpl(events, new Fraction(1, 1));
}

export function DurationToLilyPond(duration: Fraction)
{
    switch(duration.num)
    {
        case 1:
            return duration.den;
        case 3:
            return (duration.den / 2) + ".";
    }

    throw new Error("Illegal duration value: " + duration.ToString());
}