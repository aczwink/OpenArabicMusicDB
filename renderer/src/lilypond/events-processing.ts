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
import { MusicEvent, MusicEventType, NotesOrRestsEvent, RepeatEvent } from "../model/score";
import { ComputeDurationOfEvents, DurationToLilyPond } from "./duration";
import { ToLilypondNote } from "./notes";
import { MaqamIdToLilyPond } from "./maqam";

interface EventProcessor
{
    readonly options: { unfoldRepeats: boolean };
    state: { //TODO: this is only internally used
        timeSignature: Fraction;
    };

    RenderNotes(event: NotesOrRestsEvent): string;
}

async function GenerateCodeForRepeat(event: RepeatEvent, processor: EventProcessor)
{
    const nested = await ProcessEventsAndGenCode(event.nestedEvents, processor);

    let repeatType = "volta";

    if(processor.options.unfoldRepeats)
        repeatType = "unfold";
    else
    {
        const duration = ComputeDurationOfEvents(event.nestedEvents);
        if( duration.Equals(processor.state.timeSignature.Scale(1)) || duration.Equals(processor.state.timeSignature.Scale(2)) ) //TODO: time signature is not reduced
            repeatType = "percent";
    }

    return `\\repeat ${repeatType} 2 { ${nested} }`;
}

export async function ProcessEventsAndGenCode(event: MusicEvent | MusicEvent[], processor: EventProcessor): Promise<string>
{
    if(Array.isArray(event))
    {
        const parts = await event.Values().Map(x => ProcessEventsAndGenCode(x, processor)).PromiseAll();
        return parts.join("\n");
    }

    switch(event.type)
    {
        case MusicEventType.Alternative:
        {
            const codes = [];
            for (const alt of event.alternative)
            {
                const code = await ProcessEventsAndGenCode(alt.events, processor);
                codes.push("{" + code + "}");
            }

            const line = codes.join(" ");
            return `\\alternative { ${line} }`;
        }

        case MusicEventType.Cadenza:
        {
            const code = await ProcessEventsAndGenCode(event.events, processor);
            
            return `\\cadenzaOn ${code} \\cadenzaOff`;
        }

        case MusicEventType.LineBreak:
            return "\\break";
        case MusicEventType.NotesOrRests:
            return processor.RenderNotes(event);
        case MusicEventType.Pickup:
        {
            const duration = ComputeDurationOfEvents(event.events);
            const lyDuration = DurationToLilyPond(duration);
            const pickupCode = await ProcessEventsAndGenCode(event.events, processor);

            return `\\partial ${lyDuration} ${pickupCode}`;
        }
        case MusicEventType.Repeat:
            return GenerateCodeForRepeat(event, processor);
        case MusicEventType.SegnoRepeat:
        {
            const repeated = await ProcessEventsAndGenCode(event.repeatedEvents, processor);
            const following = await ProcessEventsAndGenCode(event.followingEvents, processor);

            if(!event.fineAfterRepeat)
                throw new Error("not implemented"); //need example

            if(processor.options.unfoldRepeats)
                return `${repeated} ${following} ${repeated}`;
            
            return `\\repeat segno 2 { ${repeated} \\volta 2 \\fine \\volta 1 ${following} }`;
        }
        case MusicEventType.TextMarkup:
        {
            const style = [];

            if(event.drawBox)
                style.push("\\override #'(box-padding . 0.25) \\box");
            if(event.italics)
                style.push("\\italic");

            const styleLine = style.join(" ");
            return `\\mark \\markup { ${styleLine} "${event.text}" }`;
        }

        case MusicEventType.Tuplet:
        {
            const rendered = processor.RenderNotes({
                notesOrRests: event.notesOrRests,
                type: MusicEventType.NotesOrRests
            });
            return `\\tuplet ${event.ratioNumerator}/${event.ratioDenominator} { ${rendered} } `;
        }

        case MusicEventType.UpdateMaqam:
            const keyPitch = ToLilypondNote(event.pitch, "english");
            return `\\key ` + keyPitch + " \\" + MaqamIdToLilyPond(event.maqamId);

        case MusicEventType.UpdateRhythm:
            return "";

        case MusicEventType.UpdateTempo:
            return "\\tempo " + DurationToLilyPond(event.duration) + " = " + event.tempo

        case MusicEventType.UpdateTimeSignature:
            processor.state.timeSignature = new Fraction(event.num, event.den);
            return `\\time ${event.num}/${event.den}`;
    }
}