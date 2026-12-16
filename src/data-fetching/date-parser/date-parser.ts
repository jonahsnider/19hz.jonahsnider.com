import * as Sentry from '@sentry/astro';
import { parse } from 'chrono-node';
import { identifyDateFormat } from './heuristic.ts';
import { getTimezoneForRegion } from './timezone.ts';

export function parseEventDate(
	rawDate: string,
	region: string,
	now?: Date,
):
	| undefined
	| {
			raw: string;
			start: Date;
			end: Date | undefined;
	  } {
	const identified = identifyDateFormat(rawDate, now);

	if (!identified) {
		Sentry.captureException(new RangeError(`Unable to normalize event date: ${rawDate}`));
		return undefined;
	}

	// Replace characters that confuse chrono and add timezone base on what region the event is in
	const normalized = `${identified} ${getTimezoneForRegion(region)}`;

	const [parsed] = parse(normalized, now);

	if (!parsed) {
		Sentry.captureException(new RangeError(`Unable to parse event date after normalize: ${rawDate}`));
		return undefined;
	}

	return {
		raw: rawDate,
		start: parsed.start.date(),
		// Chrono copies the start time when only the end date is given.
		end: parsed.end?.isCertain('hour') ? parsed.end.date() : undefined,
	};
}
