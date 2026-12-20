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
import { SingleSectionScore, UpdateMaqamEvent } from "../model/score";
import { EventsFilter } from "./EventsFilter";

class SimilarMaqamChangesFilter extends EventsFilter
{
    constructor()
    {
        super();

        this.lastMaqamId = "";
    }

    protected override FilterUpdateMaqamEvent(event: UpdateMaqamEvent): boolean
    {
        const result = event.maqamId !== this.lastMaqamId;

        this.lastMaqamId = event.maqamId;

        return result;
    }

    //State
    lastMaqamId: string;
}

export function FilterOutSimilarMaqamChanges(score: SingleSectionScore): SingleSectionScore
{
    const filter = new SimilarMaqamChangesFilter;

    return {
        events: filter.FilterEvents(score.events),
        layout: score.layout,
        meta: score.meta,
    };
}