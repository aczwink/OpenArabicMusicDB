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

import { Dictionary, Fraction, ObjectExtensions, Of } from "@aczwink/acts-util-core";
import { MusicEvent, MusicEventType, SingleSectionSheetMusic } from "./model/score";

interface AnalysisState
{
    currentMaqam?: string;
    currentRhythm: string | null;
    maqamatDurations: Dictionary<Fraction>;
    rhythmDurations: Dictionary<Fraction>;
    totalDuration: Fraction;
}

export interface AnalysisResult
{
    maqamat: { maqamId: string; factor: number }[];
    rhythms: { rhythmId: string; factor: number }[];
}

function AddDuration(durations: Dictionary<Fraction>, current: string | undefined, duration: Fraction)
{
    if(current === undefined)
        throw new Error("No maqam set");

    const value = durations[current];
    if(value === undefined)
        durations[current] = duration;
    else
        durations[current] = value.Add(duration);
}

function ProcessEvents(events: MusicEvent[], state: AnalysisState)
{
    for (const event of events)
    {
        switch(event.type)
        {
            case MusicEventType.Alternative:
                for (const alt of event.alternative)
                    ProcessEvents(alt.events, state);   
                break;
            case MusicEventType.NotesOrRests:
                for (const nor of event.notesOrRests)
                {
                    state.totalDuration = state.totalDuration.Add(nor.duration);
                    AddDuration(state.maqamatDurations, state.currentMaqam, nor.duration);
                    if(state.currentRhythm !== null)
                        AddDuration(state.rhythmDurations, state.currentRhythm, nor.duration);
                }
                break;
            case MusicEventType.Repeat:
                ProcessEvents(event.nestedEvents, state);
                break;
            case MusicEventType.SegnoRepeat:
                ProcessEvents(event.repeatedEvents, state);
                ProcessEvents(event.followingEvents, state);
                break;
            case MusicEventType.UpdateMaqam:
                state.currentMaqam = event.maqamId;
                break;
            case MusicEventType.UpdateRhythm:
                state.currentRhythm = event.rhythmId;
                break;
            case MusicEventType.UpdateTempo:
            case MusicEventType.UpdateTimeSignature:
                break;
        }
    }
}

export function AnalyzePerformanceReferences(performance: SingleSectionSheetMusic)
{
    const state: AnalysisState = {
        currentRhythm: null,
        maqamatDurations: {},
        rhythmDurations: {},
        totalDuration: new Fraction(0, 1)
    };
    ProcessEvents(performance.events, state);

    const total = state.totalDuration.Eval();
    return Of<AnalysisResult>({
        maqamat: ObjectExtensions.Entries(state.maqamatDurations).Map(kv => ({
            maqamId: kv.key.toString(),
            factor: kv.value!.Eval() / total
        })).ToArray(),
        rhythms: ObjectExtensions.Entries(state.rhythmDurations).Map(kv => ({
            rhythmId: kv.key.toString(),
            factor: kv.value!.Eval() / total
        })).ToArray(),
    });
}