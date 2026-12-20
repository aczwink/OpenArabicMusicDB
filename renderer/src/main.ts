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
import child_process from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { OctavePitch } from "@aczwink/openarabicmusicdb-domain/dist/OctavePitch";
import { EvaluateSheetMusic, PieceEnvironment } from "./oamdb_evaluate";
import { MultiVoiceSingleSectionScore, MusicEvent, PieceMetaInformation, Voice } from "./model/score";
import { ResolveSequence } from "./resolve-sequence";
import { GenerateLilyPondCodeFromSheetMusic } from "./lilypond/generate-code";
import { AnalyzePerformanceReferences } from "./analysis";
import { OAMDB_MusicalPerformance_Document } from "@aczwink/openarabicmusicdb-domain";
import { PianoChordsWithRhythmAccompanimentRenderer } from "./accompaniment/PianoChordsWithRhythmAccompanimentRenderer";
import { FilterOutMaqamChangesInSections } from "./events-processing/FilterOutMaqamChangesInSections";
import { FilterOutSimilarMaqamChanges } from "./events-processing/FilterOutSimilarMaqamChanges";
import { HasChords } from "./events-processing/HasChords";
import { GenerateLilyPondLyricsOnlyCode } from "./lilypond/lyrics";

export enum AccompanimentMode
{
    Chords,
    FullAccompanimentStyle,
    PianoChordsWithRhythm,
}

interface PieceInformation
{
    environment: PieceEnvironment;
    meta: PieceMetaInformation;
    performance: OAMDB_MusicalPerformance_Document;
}

async function CallLilypond(tempDir: string, lilyPondCode: string, outputFormat: "mid" | "pdf" | "png")
{
    const flag = (outputFormat === "mid") ? ("-dmidi-extension=mid") : ("--" + outputFormat);

    const promise = new Promise<void>( (resolve, reject) => {
        const process = child_process.exec("lilypond " + flag + " -", {
            cwd: tempDir,
        }, (err, _stdout, _stderr) => {
            if(err)
                reject(err.message + _stdout + _stderr);
            else
                resolve();
        });
        process.stdin?.end(lilyPondCode);
    });
    await promise;

    switch(outputFormat)
    {
        case "mid":
        case "pdf":
            await fs.promises.rename(path.join(tempDir, "-." + outputFormat), path.join(tempDir, "_output." + outputFormat));
            break;
        case "png":
            const child2 = child_process.exec("convert -trim -.png _output.png", {
                cwd: tempDir,
            });
        
            await new Promise( (resolve, reject) => {
                child2.on("exit", resolve);
                child2.on("error", reject);
            });
            break;
    }
}

async function RunLilyPond(lilyPondCode: string, outputFormat: "mid" | "pdf" | "png")
{
    const dir = await fs.promises.mkdtemp(`${os.tmpdir()}${path.sep}ame`, "utf-8");

    await CallLilypond(dir, lilyPondCode, outputFormat);

    const outputPath = path.join(dir, "_output." + outputFormat);
    const data = await fs.promises.readFile(outputPath);

    await fs.promises.rm(dir, { recursive: true });

    return data;
}

export async function AnalyzePieceCrossReferences(pieceInfo: PieceInformation)
{
    const evaled = await EvaluateSheetMusic(pieceInfo.performance, pieceInfo.meta, pieceInfo.environment);
    const layout = ResolveSequence(evaled, pieceInfo.meta.formId);

    return AnalyzePerformanceReferences(layout);
}

async function GenerateAccompaniment(events: MusicEvent[], mode: AccompanimentMode, env: PieceEnvironment): Promise<Voice>
{
    switch(mode)
    {
        case AccompanimentMode.Chords:
            return {
                events,
                isChordNamesVoice: true
            };
        case AccompanimentMode.FullAccompanimentStyle:
            throw new Error("TODO: implement me");
        case AccompanimentMode.PianoChordsWithRhythm:
            const pcwr = new PianoChordsWithRhythmAccompanimentRenderer(env);
            return {
                events: await pcwr.Generate(events),
                isChordNamesVoice: false
            };
    }
}

export async function GenerateMIDI(pieceInfo: PieceInformation, targetPitch: OctavePitch, accompanimentMode: AccompanimentMode)
{
    const evaled = await EvaluateSheetMusic(pieceInfo.performance, pieceInfo.meta, pieceInfo.environment);
    const layout = ResolveSequence(evaled, pieceInfo.meta.formId);
    //const tranposed = await TransposeTo(layout, targetPitch); //in future lilypond should not be used for midi generation to support stuff like accompaniments and so on. for that real note transposition is required
    const transposed = layout;

    const acc = await GenerateAccompaniment(transposed.events, accompanimentMode, pieceInfo.environment);
    const final: MultiVoiceSingleSectionScore = {
        layout: transposed.layout,
        meta: transposed.meta,
        voices: [
            {
                events: transposed.events,
                isChordNamesVoice: false
            },
            acc
        ]
    };

    const code = await GenerateLilyPondCodeFromSheetMusic(final, targetPitch, {
        env: pieceInfo.environment,
        unfoldRepeats: true
    });

    return RunLilyPond(code, "mid");
}

export async function RenderAsPDF(pieceInfo: PieceInformation, targetPitch: OctavePitch)
{
    const evaled = await EvaluateSheetMusic(pieceInfo.performance, pieceInfo.meta, pieceInfo.environment);
    const filtered = FilterOutMaqamChangesInSections(evaled);
    const layout = ResolveSequence(filtered, pieceInfo.meta.formId);
    const filtered2 = FilterOutSimilarMaqamChanges(layout);
    //TODO: real transpose
    const transposed = filtered2;

    const final: MultiVoiceSingleSectionScore = {
        layout: transposed.layout,
        meta: transposed.meta,
        voices: [
            {
                events: transposed.events,
                isChordNamesVoice: false
            },
        ]
    };
    if(HasChords(transposed.events))
    {
        const acc = await GenerateAccompaniment(transposed.events, AccompanimentMode.Chords, pieceInfo.environment);
        final.voices.unshift(acc);
    }

    const code = await GenerateLilyPondCodeFromSheetMusic(final, targetPitch, {
        env: pieceInfo.environment,
        unfoldRepeats: false
    });

    return RunLilyPond(code, "pdf");
}

export function RenderLyrics(meta: PieceMetaInformation)
{
    const code = GenerateLilyPondLyricsOnlyCode(meta.title, meta.composerName, meta.lyrics);

    return RunLilyPond(code, "pdf");
}