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

import { MusicEvent, MusicEventType, Section, Score, SingleSectionScore } from "./model/score";

function LayoutSectionsWithDasSegnoAlFine(sections: Section[]): MusicEvent[]
{
    return [
        {
            type: MusicEventType.Repeat,
            nestedEvents: sections[0]!.events,
        },
        {
            type: MusicEventType.SegnoRepeat,
            repeatedEvents: [
                {
                    type: MusicEventType.Repeat,
                    nestedEvents: sections[1]!.events
                }
            ],
            fineAfterRepeat: true,
            followingEvents: sections[2]!.events,
        }
    ];
}

function DoLayout(sections: Section[], sectionSequence: number[], formId: string): MusicEvent[]
{
    switch(formId)
    {
        case "longa":
            return [
                {
                    type: MusicEventType.TextMarkup,
                    drawBox: true,
                    text: "I",
                    italics: false,
                },
                ...sections[0]!.events,
                {
                    type: MusicEventType.LineBreak,
                },
                {
                    type: MusicEventType.TextMarkup,
                    drawBox: true,
                    text: "تسليم",
                    italics: false,
                },
                ...sections[1]!.events,
                {
                    type: MusicEventType.LineBreak,
                },
                {
                    type: MusicEventType.TextMarkup,
                    drawBox: true,
                    text: "II",
                    italics: false,
                },
                ...sections[2]!.events,
                {
                    type: MusicEventType.LineBreak,
                },
                {
                    type: MusicEventType.TextMarkup,
                    drawBox: true,
                    text: "III",
                    italics: false,
                },
                ...sections[3]!.events,
                {
                    type: MusicEventType.LineBreak,
                },
                {
                    type: MusicEventType.TextMarkup,
                    drawBox: true,
                    text: "IV",
                    italics: false,
                },
                ...sections[4]!.events,
            ];
    }

    if(sectionSequence.Equals([0]))
    {
        return sections[0]!.events;
    }
    else if(sectionSequence.Equals([0, 1, 2]))
    {
        return [
            ...sections[0]!.events,
            ...sections[1]!.events,
            ...sections[2]!.events
        ];
    }
    else if(sectionSequence.Equals([0, 1, 2, 1]))
    {
        return [
            ...sections[0]!.events,
            {
                type: MusicEventType.SegnoRepeat,
                repeatedEvents: sections[1]!.events,
                fineAfterRepeat: true,
                followingEvents: sections[2]!.events,
            }
        ];
    }
    else if(sectionSequence.Equals([0, 1, 2, 1, 3, 1]))
    {
        return [
            ...sections[0]!.events,
            {
                type: MusicEventType.SegnoRepeat,
                repeatedEvents: sections[1]!.events,
                fineAfterRepeat: true,
                followingEvents: sections[2]!.events,
            },
            ...sections[3]!.events,
            ...sections[1]!.events,
        ];
    }
    else if(sectionSequence.Equals([0, 0, 1, 1, 2, 1, 1]))
    {
        return LayoutSectionsWithDasSegnoAlFine(sections);
    }
    else
    {
        console.log(sectionSequence);
        throw new Error("Method not implemented.");
    }
}

export function ResolveSequence(sheetMusic: Score, formId: string): SingleSectionScore
{
    const flattened = DoLayout(sheetMusic.sections, sheetMusic.sectionSequence, formId);

    return {
        events: flattened,
        layout: sheetMusic.layout,
        meta: sheetMusic.meta,
    };
}