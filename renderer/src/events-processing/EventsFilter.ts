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
import { MusicEvent, MusicEventType, UpdateMaqamEvent } from "../model/score";

export class EventsFilter
{
    public FilterEvents(events: MusicEvent[]): MusicEvent[]
    {
        return events.Values()
            .Map(this.FilterEvent.bind(this))
            .NotNull()
            .ToArray();
    }

    //Protected methods
    protected FilterUpdateMaqamEvent(event: UpdateMaqamEvent)
    {
        return true;
    }

    //Private methods
    private FilterEvent(event: MusicEvent): MusicEvent | null
    {
        switch(event.type)
        {
            case MusicEventType.Repeat:
                const nested = this.FilterEvents(event.nestedEvents);
                if(!nested.IsEmpty())
                {
                    return {
                        type: MusicEventType.Repeat,
                        nestedEvents: nested
                    };
                }
                break;
            case MusicEventType.UpdateMaqam:
                if(this.FilterUpdateMaqamEvent(event))
                    return event;
                break;
            default:
                return event;
        }

        return null;
    }
}