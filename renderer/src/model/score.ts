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

import { OctavePitch } from "@aczwink/openarabicmusicdb-domain/dist/OctavePitch";
import { NoteOrRest } from "./Note";
import { TimedChord } from "./Chord";
import { Fraction } from "@aczwink/acts-util-core";
import { OAMDB_MusicalPerformance_LayoutInfo } from "@aczwink/openarabicmusicdb-domain";

export enum MusicEventType
{
    Alternative,
    Cadenza,
    LineBreak,
    NotesOrRests,
    Pickup,
    Repeat,
    SegnoRepeat,
    TextMarkup,
    Tuplet,
    UpdateMaqam,
    UpdateRhythm,
    UpdateTempo,
    UpdateTimeSignature,
}

export interface AlternativeEvent
{
    type: MusicEventType.Alternative;
    alternative: {
        events: MusicEvent[];
    }[];
}

export interface CadenzaEvent
{
    type: MusicEventType.Cadenza;
    events: MusicEvent[];
}

export interface LineBreakEvent
{
    type: MusicEventType.LineBreak;
}

export interface NotesOrRestsEvent
{
    type: MusicEventType.NotesOrRests;
    chords?: TimedChord[];
    notesOrRests: NoteOrRest[];
}

export interface PickupEvent
{
    type: MusicEventType.Pickup;
    events: MusicEvent[];
}

export interface RepeatEvent
{
    type: MusicEventType.Repeat;
    nestedEvents: MusicEvent[];
}

export interface SegnoRepeatEvent
{
    type: MusicEventType.SegnoRepeat;
    fineAfterRepeat: boolean;
    followingEvents: MusicEvent[];
    repeatedEvents: MusicEvent[];
}

export interface TextMarkupEvent
{
    type: MusicEventType.TextMarkup;
    drawBox: boolean;
    italics: boolean;
    text: string;
}

export interface TupletEvent
{
    type: MusicEventType.Tuplet;
    notesOrRests: NoteOrRest[];
    ratioNumerator: number;
    ratioDenominator: number;
}

export interface UpdateMaqamEvent
{
    type: MusicEventType.UpdateMaqam;
    pitch: OctavePitch;
    maqamId: string;
}

export interface UpdateRhythmEvent
{
    type: MusicEventType.UpdateRhythm;
    rhythmId: string;
}

export interface UpdateTempoEvent
{
    type: MusicEventType.UpdateTempo;
    tempo: number;
    duration: Fraction;
}

export interface UpdateTimeSignatureEvent
{
    type: MusicEventType.UpdateTimeSignature;
    num: number;
    den: number;
}

export type MusicEvent = AlternativeEvent
    | CadenzaEvent
    | NotesOrRestsEvent
    | LineBreakEvent
    | PickupEvent | RepeatEvent | SegnoRepeatEvent
    | TextMarkupEvent
    | TupletEvent
    | UpdateMaqamEvent
    | UpdateRhythmEvent | UpdateTempoEvent | UpdateTimeSignatureEvent;

export interface Section
{
    events: MusicEvent[];
}

export interface PieceMetaInformation
{
    composerName: string;
    formId: string;
    lyrics: string;
    title: string;
}

export interface Score
{
    layout: OAMDB_MusicalPerformance_LayoutInfo;
    meta: PieceMetaInformation;
    sections: Section[];
    sectionSequence: number[];
}

export interface SingleSectionScore
{
    layout: OAMDB_MusicalPerformance_LayoutInfo;
    meta: PieceMetaInformation;
    events: MusicEvent[];
}

export interface Voice
{
    events: MusicEvent[];
    isChordNamesVoice: boolean;
}

export interface MultiVoiceSingleSectionScore
{
    layout: OAMDB_MusicalPerformance_LayoutInfo;
    meta: PieceMetaInformation;
    voices: Voice[];
}