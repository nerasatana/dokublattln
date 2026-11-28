// German stopwords, ignored when looking for similar entries.
// Lower case without umlaut dots, as normalizeWord() returns them.
export const STOPWORDS = new Set(
  `
  aber alle allem allen aller alles als also am an ander andere anderen auch auf aus bei beim bin bis bitte bzw
  da dabei damit dann das dass dein deine dem den denn der des dessen dich die dies diese diesem diesen dieser
  dieses dir doch dort du durch ein eine einem einen einer eines einmal er es etc etwa euch euer fur gegen
  gibt hat hatte hier hin hinter ich ihm ihn ihnen ihr ihre im immer in ins ist ja jede jedem jeden jeder
  jedes jetzt kann kein keine keinen konnen man mehr mein meine mit muss nach nein nicht nichts noch nun nur
  ob oder ohne sehr sein seine sich sie sind so sollen soll sondern sowie uber um und uns unser unter vom von
  vor war waren was weil wenn wer werden wie wieder will wir wird wo wurde zu zum zur zwar zwischen
  bzw usw ggf inkl evtl z b d h ca nr tel fax
  `
    .split(/\s+/)
    .filter(Boolean),
);
