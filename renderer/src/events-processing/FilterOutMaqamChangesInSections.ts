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
import { Score, Section, UpdateMaqamEvent } from "../model/score";
import { EventsFilter } from "./EventsFilter";

class MaqamChangesInSectionsFilter extends EventsFilter
{
    constructor()
    {
        super();

        this.foundMaqamEvent = false;
    }

    protected override FilterUpdateMaqamEvent(event: UpdateMaqamEvent): boolean
    {
        const result = !this.foundMaqamEvent;

        this.foundMaqamEvent = true;

        return result;
    }

    //State
    foundMaqamEvent: boolean;
}

export function FilterOutMaqamChangesInSections(score: Score): Score
{
    function filter(section: Section): Section
    {
        const filter = new MaqamChangesInSectionsFilter;
        return {
            events: filter.FilterEvents(section.events)
        };
    }

    return {
        layout: score.layout,
        meta: score.meta,
        sections: score.sections.map(filter),
        sectionSequence: score.sectionSequence
    }
}