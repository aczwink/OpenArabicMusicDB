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

interface AttachmentDefinition
{
    comment: string;
    contentType: string;
    type: "public";
    uri: string;
}

interface MaqamDefinition
{
    explanation: string;
    maqam: string;
}

interface RhythmDefinition
{
    explanation: string;
    rhythm: string;
}

export interface MusicialPieceDefinition
{
    attachments: AttachmentDefinition[];
    composer: string;
    dialect?: string;
    form: string;
    lyrics?: string;
    maqamat?: MaqamDefinition[];
    name: string;
    releaseDate?: string;
    rhythms?: RhythmDefinition[];
    singers?: string[];
    songWriter?: string;
    text: string;
}