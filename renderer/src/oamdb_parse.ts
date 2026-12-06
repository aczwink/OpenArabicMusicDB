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
import { OAMDB_SheetMusic_Document, OAMDB_SheetMusic_Event, OAMDB_SheetMusic_EventType, OAMDB_SheetMusic_LayoutInfo, OAMDB_SheetMusic_Section } from "@aczwink/openarabicmusicdb-domain";

interface AlternativeDefinition
{
    alternative: { events: EventDefinition[]; }[];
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

interface TimeSignatureDefinition
{
    timeSignature: string;
}

type EventDefinition = AlternativeDefinition | LilypondDefinition | MaqamDefinition | PickupDefinition | RelativePitchDefinition | RepeatDefinition | RhythmDefinition | TempoDefinition | TimeSignatureDefinition;

interface SectionDefinition
{
    chordLanguage?: "lilypond-english" | "lilypond-italian";
    events: EventDefinition[];
    melodyLanguage: "lilypond-english" | "lilypond-italian";
    name: string;
}

interface PerformanceDefiniton
{
    layout: OAMDB_SheetMusic_LayoutInfo;
    sections: SectionDefinition[];
    sectionsSequence: string[];
}

function ParseEventDefinition(def: EventDefinition): OAMDB_SheetMusic_Event
{
    if("alternative" in def)
    {
        //TODO: implement me
        return {
            type: OAMDB_SheetMusic_EventType.LilyPondMusic,
            notes: "do"
        };
    }
    else if("notes" in def)
    {
        return {
            type: OAMDB_SheetMusic_EventType.LilyPondMusic,
            chords: def.chords as any,
            notes: def.notes
        };
    }
    else if("maqam" in def)
    {
        return {
            type: OAMDB_SheetMusic_EventType.UpdateMaqam,
            maqamId: def.maqam,
            octavePitch: def.pitch
        };
    }
    else if("pickup" in def)
    {
        //TODO: implement me
        return {
            type: OAMDB_SheetMusic_EventType.LilyPondMusic,
            notes: "do"
        };
    }
    else if("relativePitch" in def)
    {
        return {
            type: OAMDB_SheetMusic_EventType.UpdateRelativePitch,
            pitch: def.relativePitch
        };
    }
    else if("repeat" in def)
    {
        return {
            type: OAMDB_SheetMusic_EventType.Repeat,
            music: def.repeat.map(ParseEventDefinition)
        };
    }
    else if("rhythm" in def)
    {
        return {
            type: OAMDB_SheetMusic_EventType.UpdateRhythm,
            rhythmId: def.rhythm
        };
    }
    else if("tempo" in def)
    {
        return {
            type: OAMDB_SheetMusic_EventType.UpdateTempo,
            durationValue: def.durationValue,
            tempo: def.tempo
        };
    }
    else
    {
        const parts = def.timeSignature.split("/").map(x => parseInt(x));
        return {
            type: OAMDB_SheetMusic_EventType.UpdateTimeSignature,
            denominator: parts[1]!,
            numerator: parts[0]!
        };
    }
}

function ParseSection(def: SectionDefinition): OAMDB_SheetMusic_Section
{
    return {
        events: def.events.map(ParseEventDefinition),
        melodyLanguage: def.melodyLanguage === "lilypond-english" ? "english" : "italian",
        chordLanguage: def.chordLanguage === "lilypond-english" ? "english" : "italian",
    };
}

export async function LoadOAMDBPerformance(filePath: string): Promise<OAMDB_SheetMusic_Document>
{
    const def = await ReadObjectFile<PerformanceDefiniton>(filePath);

    return {
        layout: def.layout,
        sections: def.sections.map(ParseSection),
        sectionsSequence: def.sectionsSequence.map( x => def.sections.findIndex(y => y.name === x) )
    };
}