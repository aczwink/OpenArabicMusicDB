/**
 * OpenArabicMusicDB
 * Copyright (C) 2025-2026 Amir Czwink (amir130@hotmail.de)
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
import "@aczwink/acts-util-core";
import { ReadObjectFile } from "@aczwink/acts-util-node";
import fs from "fs";
import path from "path";
import { OpenArabicMusicDBDialect, OpenArabicMusicDBDocument, OpenArabicMusicDBForm, OpenArabicMusicDBJins, OpenArabicMusicDBMaqam, OpenArabicMusicDBMusicalPiece, OpenArabicMusicDBPerson, OpenArabicMusicDBRhythm, OpenArabicMusicDBWikiArticle } from "@aczwink/openarabicmusicdb-domain";
import YAML from 'yaml';
import { ParseOctavePitch } from "@aczwink/openarabicmusicdb-domain/dist/OctavePitch";
import { JSONSchemaLoader } from "./JSONSchemaLoader";
import { MusicialPieceDefinition } from "./data-definitions";

function Validate(data: any, schemaFileTitle: string, schemaLoader: JSONSchemaLoader, dataFilePath: string, failOnInvalid: boolean = true)
{
    const result = schemaLoader.Validate(data, schemaFileTitle);
    if(!result)
    {
        if(failOnInvalid === true)
            throw new Error(dataFilePath + " is not valid!");
        else
            console.log(dataFilePath, "is not valid!");
    }
}

async function* ReadDirectoryRecursively(inputPath: string, parentPath: string): AsyncGenerator<{ filePath: string; parentPath: string; }>
{
    const children = await fs.promises.readdir(inputPath);
    for (const child of children)
    {
        const childPath = path.join(inputPath, child);
        const stats = await fs.promises.stat(childPath);
        if(stats.isDirectory())
            yield* ReadDirectoryRecursively(childPath, path.join(parentPath, child));
        else
        {
            yield {
                filePath: childPath,
                parentPath
            };
        }
    }
}

async function ReadAjnas(inputPath: string)
{
    const children = await fs.promises.readdir(inputPath);
    const result: OpenArabicMusicDBJins[] = [];
    for (const child of children)
    {
        const childPath = path.join(inputPath, child);
        const content = await fs.promises.readFile(childPath, "utf-8");
        const data = YAML.parse(content);

        const parsed = path.parse(childPath);

        result.push({
            basePitch: ParseOctavePitch(data.basePitch),
            id: parsed.name,
            name: data.name,
            intervals: data.intervals,
            text: data.text ?? "",
        });
    }

    return result;
}

async function ReadDialects(inputPath: string)
{
    const children = await fs.promises.readdir(inputPath);
    const result: OpenArabicMusicDBDialect[] = [];
    for (const child of children)
    {
        const childPath = path.join(inputPath, child);
        const content = await fs.promises.readFile(childPath, "utf-8");
        const data = YAML.parse(content);

        const parsed = path.parse(childPath);

        result.push({
            id: parsed.name,
            name: data.name,
        });
    }

    return result;
}

async function ReadForms(inputPath: string)
{
    const children = await fs.promises.readdir(inputPath);
    const result: OpenArabicMusicDBForm[] = [];
    for (const child of children)
    {
        const childPath = path.join(inputPath, child);
        const content = await fs.promises.readFile(childPath, "utf-8");
        const data = YAML.parse(content);

        const parsed = path.parse(childPath);

        result.push({
            hasLyrics: data.hasLyrics,
            id: parsed.name,
            name: data.name,
        });
    }

    return result;
}

async function ReadMaqamat(inputPath: string, ajnas: OpenArabicMusicDBJins[])
{
    const children = await fs.promises.readdir(inputPath);
    const result: OpenArabicMusicDBMaqam[] = [];
    for (const child of children)
    {
        const childPath = path.join(inputPath, child);
        const content = await fs.promises.readFile(childPath, "utf-8");
        const data = YAML.parse(content);

        const parsed = path.parse(childPath);
        const jins = ajnas.find(x => x.id === data.rootJins)!;

        result.push({
            dominant: data.dominant,
            id: parsed.name,
            name: data.name,
            basePitch: (data.basePitch === undefined) ? jins.basePitch : ParseOctavePitch(data.basePitch),
            rootJinsId: data.rootJins,
            additionalIntervals: data.additionalIntervals,
            text: data.text,
            branchingAjnas: (data.forms.map((x: any) => x.branchingJins))
        });
    }

    return result;
}

async function ReadMusicalPieces(dbSrcPath: string, forms: OpenArabicMusicDBForm[], persons: OpenArabicMusicDBPerson[], schemaLoader: JSONSchemaLoader)
{
    function YearToCentury(year: number)
    {
        const century = Math.floor(year / 100) + 1;
        return century + "th century";
    }

    function FormReleaseDate(composerId: string, releaseDate?: string)
    {
        if(releaseDate === undefined)
        {
            const composer = persons.find(x => x.id === composerId);
            if(composer === undefined)
                throw new Error("Database error - missing composer: " + composerId);

            if(composer.lifeTime !== undefined)
            {
                if(composer.lifeTime.deathYear === undefined)
                    return YearToCentury(composer.lifeTime.birthYear);
                return YearToCentury(Math.round((composer.lifeTime.birthYear + composer.lifeTime.deathYear) / 2));
            }
            return "unknown";
        }

        return releaseDate;
    }

    const inputPath = dbSrcPath + "/musical_pieces";
    const result: OpenArabicMusicDBMusicalPiece[] = [];
    for await (const fileEntry of ReadDirectoryRecursively(inputPath, "/musical_pieces"))
    {
        const ext = path.extname(fileEntry.filePath);

        if(ext === ".yaml")
        {
            const content = await fs.promises.readFile(fileEntry.filePath, "utf-8");
            const data = YAML.parse(content);
        
            Validate(data, "Score.json", schemaLoader, fileEntry.filePath);
            continue;
        }

        if(ext !== ".yml")
            continue;

        const content = await fs.promises.readFile(fileEntry.filePath, "utf-8");
        const data = YAML.parse(content) as MusicialPieceDefinition;

        Validate(data, "OpenArabicMusicDB_Piece.json", schemaLoader, fileEntry.filePath, false);

        const parsed = path.parse(fileEntry.filePath);
        const form = forms.find(x => x.id === data.form)!;

        let hasPerformance = false;
        for (const attachment of data.attachments)
        {
            if((attachment.type === "public") && (!attachment.uri.startsWith("/")))
            {
                const absPath = path.join(fileEntry.parentPath, attachment.uri);
                attachment.uri = absPath.ReplaceAll("\\", "/");
            }
            if(attachment.contentType === "application/yaml")
                hasPerformance = true;
        }

        const pieceId = parsed.name;

        if(hasPerformance && (data.maqamat !== undefined))
            throw new Error("You cannot have both, maqamat definitions and musical performances. Remove the maqamat definitions as they are deprecated. Piece: " + pieceId);
        if(hasPerformance && (data.rhythms !== undefined))
            throw new Error("You cannot have both, rhythm definitions and musical performances. Remove the rhythm definitions as they are deprecated. Piece: " + pieceId);
        if(form.hasLyrics)
        {
            if(data.dialect === undefined)
                throw new Error("Missing dialect for piece: " + pieceId);
            if(data.lyrics === undefined)
                throw new Error("Missing lyrics for piece: " + pieceId);
            if(data.singers === undefined)
                throw new Error("Missing singers for piece: " + pieceId);
            if(data.songWriter === undefined)
                throw new Error("Missing songWriter for piece: " + pieceId);
        }
        
        result.push({
            composerId: data.composer,
            formId: data.form,
            id: pieceId,
            name: data.name,
            releaseDate: FormReleaseDate(data.composer, data.releaseDate),
            text: data.text,
            maqamat: data.maqamat?.map(x => ({ maqamId: x.maqam, explanation: x.explanation })) ?? [], //TODO: analysis results should go in here :)
            rhythms: data.rhythms?.map(x => ({ rhythmId: x.rhythm, explanation: x.explanation })) ?? [], //TODO: analysis results should go in here :)
            lyrics: form.hasLyrics ? ({
                dialectId: data.dialect!,
                singerIds: data.singers!,
                songWriterId: data.songWriter!,
                text: data.lyrics!
            }) : undefined,
            attachments: data.attachments,
        });
    }

    return result;
}

async function ReadPersons(dbSrcPath: string)
{
    function ParseLifeTime(lifeTime?: string)
    {
        if(lifeTime === undefined)
            return undefined;

        const lifeTimeParts = lifeTime.split("-").map(x => x.trim());

        return {
            birthYear: parseInt(lifeTimeParts[0]),
            deathYear: (lifeTimeParts[1].length === 0) ? undefined : parseInt(lifeTimeParts[1]),
        };
    }

    const result: OpenArabicMusicDBPerson[] = [];
    const inputPath = dbSrcPath + "/persons";
    for await (const fileEntry of ReadDirectoryRecursively(inputPath, "/persons"))
    {
        const data = await ReadObjectFile<any>(fileEntry.filePath);
        const parsed = path.parse(fileEntry.filePath);

        result.push({
            lifeTime: ParseLifeTime(data.lifeTime),
            origin: data.origin,
            id: parsed.name,
            name: data.name,
            text: data.text,
            locations: (typeof data.locations === "string") ? [data.locations] : data.locations,
            image: data.image
        });
    }

    return result;
}

async function ReadRhythms(inputPath: string)
{
    const children = await fs.promises.readdir(inputPath);
    const result: OpenArabicMusicDBRhythm[] = [];
    for (const child of children)
    {
        const childPath = path.join(inputPath, child);
        const content = await fs.promises.readFile(childPath, "utf-8");
        const data = YAML.parse(content);

        const parsed = path.parse(childPath);

        result.push({
            id: parsed.name,
            alternativeNames: data.alternativeNames,
            category: data.category,
            usageText: data.usageText,
            name: data.name,
            text: data.text,
            timeSignatureNumerators: ("timeSignatureNumerators" in data) ? data.timeSignatureNumerators : [data.timeSignatureNumerator],
            rhythm: data.definition
        });
    }

    return result;
}

async function ReadWikiArticles(inputPath: string)
{
    const articleFiles = await fs.promises.readdir(inputPath);
    const articles: OpenArabicMusicDBWikiArticle[] = [];
    for (const articleFile of articleFiles)
    {
        const childPath = path.join(inputPath, articleFile);
        let text = await fs.promises.readFile(childPath, "utf-8");

        text = text.replace(/<!--[\s\S]+-->/, "");

        const parsed = path.parse(childPath);
        articles.push({
            text,
            title: parsed.name
        })
    }

    return articles;
}

async function BuildDatabase(dbSrcPath: string)
{
    const schemaLoader = new JSONSchemaLoader("../schemas");
    await schemaLoader.Load("OpenArabicMusicDB_Piece.json");
    await schemaLoader.Load("Score.json");

    const ajnas = await ReadAjnas(dbSrcPath + "/ajnas");
    const forms = await ReadForms(dbSrcPath + "/forms");
    const persons = await ReadPersons(dbSrcPath);

    const finalDB: OpenArabicMusicDBDocument = {
        ajnas,
        articles: await ReadWikiArticles(dbSrcPath + "/wiki"),
        dialects: await ReadDialects(dbSrcPath + "/dialects"),
        forms,
        maqamat: await ReadMaqamat(dbSrcPath + "/maqamat", ajnas),
        musicalPieces: await ReadMusicalPieces(dbSrcPath, forms, persons, schemaLoader),
        persons,
        rhythms: await ReadRhythms(dbSrcPath + "/rhythms"),
    };
    const stringified = JSON.stringify(finalDB);
    await fs.promises.writeFile("./dist/db.json", stringified, "utf-8");

    WriteStats(finalDB);
}

function WriteStats(document: OpenArabicMusicDBDocument)
{
    console.log("STATS");
    console.log("Number of pieces:", document.musicalPieces.length);
    
    let withSheetMusic = 0, withLilypond = 0;
    for (const piece of document.musicalPieces)
    {
        for (const attachment of piece.attachments)
        {
            if(attachment.comment.toLowerCase().includes("sheet music"))
            {
                withSheetMusic++;
                break;
            }
        }

        for (const attachment of piece.attachments)
        {
            if(attachment.contentType === "text/x-lilypond")
            {
                withLilypond++;
                break;
            }
        }

        if(piece.sheetMusic !== undefined)
        {
            withSheetMusic++;
            withLilypond++;
        }
    }

    console.log("Pieces with sheet music:", Math.round(withSheetMusic / document.musicalPieces.length * 100) + "%");
    console.log("Pieces with transposable sheet music:", Math.round(withLilypond / document.musicalPieces.length * 100) + "%");
}

const dbSrcPath = process.argv[2];
BuildDatabase(dbSrcPath);