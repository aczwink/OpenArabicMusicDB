\version "2.26.0"
\include "turkish-makam.ly"

\header {
  title = "Gürcü Kızı"
  composer = "Yurdal Tokcan"
}

melody = \relative {
  \key a \huseyni
  \time 7/8
  \tempo 4 = 120 %TODO: real tempo
  
  \repeat volta 2
  {
    \repeat percent 3
    {
      a' a a8 a a |
    }
    a4 a a r8 |
  }
  \repeat volta 2
  {
    %TODO segno here
    \repeat percent 2
    {
      a bfc c d e4 d8 |
      e4 e8 d e4 d8 |
    }
    \repeat percent 2
    {
      d g fb g e4 d8 |
      e4 e8 d e4 d8 |
    }
    d c d e c4 bfc8 |
    c bfc c d bfc4 a8 |
    a e' d e c4 bfc8 |
    a4 a a r8 |
  }

  \repeat percent 2
  {
    a4 a a8 a a |
  }
  g'4 fb8 g a4 a8 |
  a4 a a8 a a |
  \repeat percent 2
  {
    d, e fb g a4 g8 |
    a4 a8 g a4 g8 |
  }
  \repeat percent 2
  {
    g c bfc c a4 g8 |
    a4 a8 g a4 g8 |
  }
  a e' d e c4 bfc8 |
  c bfc c d bfc4 a8 |
  bfc a bfc c a4 g8 |
  a g a bfc g4 fb8 |
  g fb g a fb4 e8 |
  fb e fb g e4 d8 |
  e4 e e8 e e |
  e4 e e r8 |
  \repeat percent 2
  {
    <e bfk'>4 bfk'8 a bfk a g |
    g fb g a g fb e |
  }
  \repeat percent 2
  {
    cb' d e d cb bfb a |
    g fb g a  g fb e |
  }
  e4 e e8 e e |
  e4 e e r8 |
  
  \repeat volta 2
  {
    d4 d d8 d d |
    d4 d d bfc8 |
    c4 c c8 c c |
    c4 c c a8 |
    bfc4 bfc bfc8 bfc bfc |
    bfc4 bfc bfc d8 |
    a4 a a8 a a |
    \alternative {
      { a4 a a8 bfc c | }
      { a4 a a r8 | } %TODO: jump to segno
    }
  }
  a bfc c d e4 d8 |
  d e fb g a4 g8 |
  fb g a bfc c4 bfc8 |
  a e' d c bfc a g |
  fb e d c bfc a g |
  a4\staccato r4 r4. |\fine %TODO: add son
}

\score {
  \melody
  \layout {}
  \midi {}
}