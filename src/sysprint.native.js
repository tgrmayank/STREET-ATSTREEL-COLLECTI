import * as Print from 'expo-print';
export function printHtml(html) { return Print.printAsync({ html }); }
