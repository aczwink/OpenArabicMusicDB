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

interface DocumentData
{
    bodyCode: string;
    composerName: string;
    fontSize: number;
    title: string;
}

function GenerateTagLine()
{
    const year = new Date().getFullYear();
    return `\\markup { \\abs-fontsize #11 "Released as part of https://github.com/aczwink/OpenArabicMusicDB. Copyright (C) 2025-${year} Amir Czwink" }`;
}

export function GenerateLilyPondDocumentCode(data: DocumentData)
{
    return `
\\version "2.26"
\\include "arabic.ly"

\\paper {
    property-defaults.fonts.serif = "Noto Naskh Arabic"
    property-defaults.fonts.sans = "Noto Sans Arabic"
    property-defaults.fonts.typewriter = "Noto Kufi Arabic"
}

#(set-global-staff-size ${data.fontSize})


\\markup naskh_bold = \\markup \\override #'((font-name . "Noto Naskh Arabic Bold") (font-size . 6)) \\etc
\\markup naskh_composer = \\markup \\override #'((font-name . "Noto Naskh Arabic") (font-size . 0.5)) \\etc

\\pointAndClickOff

\\header
{
title = \\markup \\naskh_bold "${data.title}"
composer = \\markup \\naskh_composer "${data.composerName}"
tagline = ${GenerateTagLine()}
}

${data.bodyCode}
`;
}