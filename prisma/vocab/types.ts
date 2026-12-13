/**
 * Compact vocabulary row used by the seed files.
 * [word, IPA transcription, part of speech, English definition,
 *  Uzbek translation, example sentence, Uzbek translation of the example]
 */
export type VocabTuple = [
  word: string,
  transcription: string,
  partOfSpeech: string,
  definitionEn: string,
  translationUz: string,
  exampleSentence: string,
  exampleTranslationUz: string,
];
