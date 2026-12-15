import { S } from './store';
export const LOGO = require('../assets/logo.png');
export const MARK = require('../assets/mark.png');
export const logoSrc = () => (S().logo ? { uri: S().logo } : LOGO);
export const markSrc = () => (S().logo ? { uri: S().logo } : MARK);
