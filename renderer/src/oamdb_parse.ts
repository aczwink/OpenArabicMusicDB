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
import { ReadObjectFile } from "@aczwink/acts-util-node";
import { OAMDB_MusicalPerformance_Document, OAMDB_MusicalPerformance_LayoutInfo, OAMDB_MusicalPerformance_Section, OAMDB_MusicalScore_Event, OAMDB_MusicalScore_EventType } from "@aczwink/openarabicmusicdb-domain";

interface AlternativeDefinition
{
    alternative: { events: EventDefinition[]; }[];
}

interface CadenzaDefinition
{
    cadenza: EventDefinition[];
}

interface LilypondDefinition
{
    chords?: string;
    notes: string;
}

interface MaqamDefinition
{
    maqam: string;
    pitch: string;
}

interface PickupDefinition
{
    pickup: EventDefinition[];
}

interface RelativePitchDefinition
{
    relativePitch: string;
}

interface RepeatDefinition
{
    repeat: EventDefinition[];
    times?: number;
}

interface RhythmDefinition
{
    rhythm: string;
}

interface TempoDefinition
{
    durationValue: string;
    tempo: number;
}

interface TextMarkupDefinition
{
    markup: {
        italics?: boolean;
        text: string;
    };
}

interface TimeSignatureDefinition
{
    timeSignature: string;
}

interface TupletDefinition
{
    notes: string;
    tuplet: string;
}

type EventDefinition = AlternativeDefinition
    | CadenzaDefinition
    | LilypondDefinition | MaqamDefinition | PickupDefinition | RelativePitchDefinition | RepeatDefinition | RhythmDefinition | TempoDefinition
    | TextMarkupDefinition
    | TimeSignatureDefinition
    | TupletDefinition;

interface SectionDefinition
{
    chordLanguage?: "lilypond-english" | "lilypond-italian";
    events: EventDefinition[];
    label?: string;
    melodyLanguage: "lilypond-english" | "lilypond-italian";
    name: string;
}

interface PerformanceDefiniton
{
    layout: OAMDB_MusicalPerformance_LayoutInfo;
    sections: SectionDefinition[];
    sectionsSequence: string[];
}

function ParseEventDefinition(def: EventDefinition): OAMDB_MusicalScore_Event
{
    if("alternative" in def)
    {
        return {
            type: OAMDB_MusicalScore_EventType.Alternative,
            alternatives: def.alternative.map(x => ({
                events: x.events.map(ParseEventDefinition)
            }))
        };
    }
    else if("cadenza" in def)
    {
        return {
            type: OAMDB_MusicalScore_EventType.Cadenza,
            events: def.cadenza.map(ParseEventDefinition),
        };
    }
    else if("notes" in def)
    {
        if("tuplet" in def)
        {
            const parts = def.tuplet.split("/").map(x => parseInt(x));
            return {
                type: OAMDB_MusicalScore_EventType.Tuplet,
                notes: def.notes,
                ratioDenominator: parts[1]!,
                ratioNumerator: parts[0]!
            };
        }
        
        return {
            type: OAMDB_MusicalScore_EventType.Music,
            chords: def.chords as any,
            notes: def.notes
        };
    }
    else if("maqam" in def)
    {
        return {
            type: OAMDB_MusicalScore_EventType.UpdateMaqam,
            maqamId: def.maqam,
            octavePitch: def.pitch
        };
    }
    else if("markup" in def)
    {
        return {
            type: OAMDB_MusicalScore_EventType.TextMarkup,
            italics: def.markup.italics ?? false,
            text: def.markup.text,
        };
    }
    else if("pickup" in def)
    {
        return {
            type: OAMDB_MusicalScore_EventType.Pickup,
            events: def.pickup.map(ParseEventDefinition)
        };
    }
    else if("relativePitch" in def)
    {
        return {
            type: OAMDB_MusicalScore_EventType.UpdateRelativePitch,
            pitch: def.relativePitch
        };
    }
    else if("repeat" in def)
    {
        //TODO: repeat count
        return {
            type: OAMDB_MusicalScore_EventType.Repeat,
            music: def.repeat.map(ParseEventDefinition)
        };
    }
    else if("rhythm" in def)
    {
        return {
            type: OAMDB_MusicalScore_EventType.UpdateRhythm,
            rhythmId: def.rhythm
        };
    }
    else if("tempo" in def)
    {
        return {
            type: OAMDB_MusicalScore_EventType.UpdateTempo,
            durationValue: def.durationValue,
            tempo: def.tempo
        };
    }
    else
    {
        const parts = def.timeSignature.split("/").map(x => parseInt(x));
        return {
            type: OAMDB_MusicalScore_EventType.UpdateTimeSignature,
            denominator: parts[1]!,
            numerator: parts[0]!
        };
    }
}

function ParseSection(def: SectionDefinition): OAMDB_MusicalPerformance_Section
{
    //TODO: label
    if(def.chordLanguage === undefined)
    {
        return {
            events: def.events.map(ParseEventDefinition),
            melodyLanguage: def.melodyLanguage,
        };
    }
    return {
        events: def.events.map(ParseEventDefinition),
        melodyLanguage: def.melodyLanguage,
        chordLanguage: def.chordLanguage,
    };
}

export async function LoadOAMDBPerformance(filePath: string): Promise<OAMDB_MusicalPerformance_Document>
{
    const def = await ReadObjectFile<PerformanceDefiniton>(filePath);

    return {
        layout: def.layout,
        sections: def.sections.map(ParseSection),
        sectionsSequence: def.sectionsSequence.map( x => def.sections.findIndex(y => y.name === x) )
    };
}