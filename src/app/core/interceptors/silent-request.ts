import { HttpContext, HttpContextToken } from '@angular/common/http';

/** Background requests run without the global loader and error toasts. */
export const IS_SILENT_REQUEST = new HttpContextToken<boolean>(() => false);

export const silentRequest = (): HttpContext => new HttpContext().set(IS_SILENT_REQUEST, true);
