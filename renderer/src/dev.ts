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
import fs from "fs";
import open from "open";
import path from "path";
import { ParseOctavePitch } from "@aczwink/openarabicmusicdb-domain/dist/OctavePitch";
import { AccompanimentMode, AnalyzePieceCrossReferences, GenerateMIDI, RenderAsPDF } from "./main";
import { OpenArabicMusicDBDocument } from "@aczwink/openarabicmusicdb-domain";
import dotenv from "dotenv";
import { LoadOAMDBPerformance } from "./oamdb_parse";

export async function DevMain()
{
    dotenv.config();

    const attachmentIndex = process.env.OAMDB_RENDERER_DEV_ATTACHMENT_INDEX! as unknown as number;
    const pieceId = process.env.OAMDB_RENDERER_DEV_PIECE_ID;
    const targetPitch = process.env.OAMDB_RENDERER_DEV_TARGET_PITCH!;

    const db = JSON.parse(await fs.promises.readFile("../builder/dist/db.json", "utf-8")) as OpenArabicMusicDBDocument;
    const piece = db.musicalPieces.find(x => x.id === pieceId)!;
    const composer = db.persons.find(x => x.id === piece.composerId)!;
    const attachment = piece.attachments[attachmentIndex]!;
    const performancePath = "../data" + attachment.uri;
    const performance = await LoadOAMDBPerformance(performancePath);

    const pieceInfo = {
        environment: {
            async lookupJins(jinsId: string)
            {
                return db.ajnas.find(x => x.id === jinsId)!;
            },

            async lookupMaqam(maqamId: string)
            {
                return db.maqamat.find(x => x.id === maqamId)!;
            },

            async lookupRhythm(rhythmId: string)
            {
                return db.rhythms.find(x => x.id === rhythmId)?.rhythm!;
            },
        },
        meta: {
            composerName: composer.name,
            formId: piece.formId,
            lyrics: piece.lyrics?.text ?? "",
            title: piece.name
        },
        performance: performance
    };

    const analysis = await AnalyzePieceCrossReferences(pieceInfo);
    console.log(analysis);

    const data = await RenderAsPDF(pieceInfo, ParseOctavePitch(targetPitch));

    await fs.promises.writeFile("dist/_out.pdf", data);

    const midData = await GenerateMIDI(pieceInfo, ParseOctavePitch(targetPitch), AccompanimentMode.PianoChordsWithRhythm);

    await fs.promises.writeFile("dist/_out.mid", midData);
    
    const absPath = path.resolve("dist/_out.pdf");
    await open(absPath, {
        wait: true
    });
}

DevMain();