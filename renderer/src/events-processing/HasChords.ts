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

import { MusicEvent, MusicEventType } from "../model/score";

export function HasChords(events: MusicEvent[]): boolean
{
    function check(event: MusicEvent)
    {
        switch(event.type)
        {
            case MusicEventType.Alternative:
                return event.alternative.Values().Map(x => HasChords(x.events)).AnyTrue();
            case MusicEventType.Cadenza:
                return HasChords(event.events);
            case MusicEventType.NotesOrRests:
                return event.chords !== undefined;
            case MusicEventType.Repeat:
                return HasChords(event.nestedEvents);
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

        return false;
    }

    return events.Values().Map(check).AnyTrue();
}