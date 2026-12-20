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

export enum OAMDB_MusicalScore_EventType
{
    Alternative,
    Cadenza,
    Music,
    Pickup,
    Repeat,
    TextMarkup,
    Tuplet,
    UpdateMaqam,
    UpdateRhythm,
    UpdateRelativePitch,
    UpdateTempo,
    UpdateTimeSignature,
}

export interface OAMDB_MusicalScore_AlternativeEvent
{
    type: OAMDB_MusicalScore_EventType.Alternative;
    alternatives: { events: OAMDB_MusicalScore_Event[]; }[];
}

export interface OAMDB_MusicalScore_CadenzaEvent
{
    type: OAMDB_MusicalScore_EventType.Cadenza;
    events: OAMDB_MusicalScore_Event[];
}

export interface OAMDB_MusicalPerformance_MusicEvent
{
    type: OAMDB_MusicalScore_EventType.Music;
    chords: string | null;
    notes: string;
}

export interface OAMDB_MusicalScore_PickupEvent
{
    type: OAMDB_MusicalScore_EventType.Pickup;
    events: OAMDB_MusicalScore_Event[];
}

export interface OAMDB_MusicalPerformance_RepeatEvent
{
    type: OAMDB_MusicalScore_EventType.Repeat;
    music: OAMDB_MusicalScore_Event[];
    repititionCount: number;
}

export interface OAMDB_MusicalScore_TextMarkupEvent
{
    type: OAMDB_MusicalScore_EventType.TextMarkup;
    italics: boolean;
    text: string;
}

export interface OAMDB_MusicalScore_TupletEvent
{
    type: OAMDB_MusicalScore_EventType.Tuplet;
    ratioNumerator: number;
    ratioDenominator: number;
    notes: string;
}

export interface OAMDB_MusicalPerformance_UpdateMaqamEvent
{
    type: OAMDB_MusicalScore_EventType.UpdateMaqam;
    maqamId: string;
    octavePitch: string;
}

export interface OAMDB_MusicalPerformance_UpdateRelativePitchEvent
{
    type: OAMDB_MusicalScore_EventType.UpdateRelativePitch;
    pitch: string;
}

export interface OAMDB_MusicalPerformance_UpdateRhythmEvent
{
    type: OAMDB_MusicalScore_EventType.UpdateRhythm;
    rhythmId: string;
}

export interface OAMDB_MusicalPerformance_UpdateTempoEvent
{
    type: OAMDB_MusicalScore_EventType.UpdateTempo;
    durationValue: string;
    tempo: number;
}

export interface OAMDB_MusicalPerformance_UpdateTimeSignatureEvent
{
    type: OAMDB_MusicalScore_EventType.UpdateTimeSignature;
    numerator: number;
    denominator: number;
}

export type OAMDB_MusicalScore_Event = OAMDB_MusicalScore_AlternativeEvent
    | OAMDB_MusicalScore_CadenzaEvent
    | OAMDB_MusicalPerformance_MusicEvent
    | OAMDB_MusicalScore_PickupEvent
    | OAMDB_MusicalPerformance_UpdateMaqamEvent
    | OAMDB_MusicalPerformance_RepeatEvent
    | OAMDB_MusicalScore_TextMarkupEvent
    | OAMDB_MusicalScore_TupletEvent
    | OAMDB_MusicalPerformance_UpdateRhythmEvent | OAMDB_MusicalPerformance_UpdateRelativePitchEvent | OAMDB_MusicalPerformance_UpdateTempoEvent | OAMDB_MusicalPerformance_UpdateTimeSignatureEvent;

export type OAMDB_MusicalScore_NoteLanguage = "arabic" | "lilypond-english" | "lilypond-italian";

export interface OAMDB_MusicalPerformance_Section
{
    chordLanguage: OAMDB_MusicalScore_NoteLanguage | null;
    events: OAMDB_MusicalScore_Event[];
    label: string | null;
    melodyLanguage: OAMDB_MusicalScore_NoteLanguage;
}

export interface OAMDB_MusicalPerformance_LayoutInfo
{
    globalStaffSize: number;
    includeLyrics: boolean;
    useTwoColumnsForLyrics: boolean;
}

export interface OAMDB_MusicalScore_Document
{
    layout: OAMDB_MusicalPerformance_LayoutInfo;
    sections: OAMDB_MusicalPerformance_Section[];
    sectionsSequence: number[];
}