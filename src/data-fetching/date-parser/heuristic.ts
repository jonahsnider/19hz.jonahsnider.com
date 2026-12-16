import { parseDate } from 'chrono-node';
import { addDays, format, parse } from 'date-fns';

/**
 * Thu: Oct 24 (8pm)
 * Fri: Jan 10, 2025 (8pm)
 * Sat: Oct 26 (9:30pm)
 */
const SINGLE_DAY_START_TIME_REGEX =
	/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun): (?<date>(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}(?:, \d{4})?) \((?<startTime>\d{1,2}(?::\d{2})?[ap]m)\)$/i;

/**
 * Thu: Oct 24 (8pm-12am)
 * Fri: Jan 17, 2025 (9pm-1am)
 * Fri: Oct 25 (4:30pm-9:30pm)
 * Fri: Jun 4, 2027 (Fri: 7pm-Sun: 8am)
 */
const START_END_TIME_REGEX =
	/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun): (?<date>(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}(?:, \d{4})?) \((?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun): )?(?<startTime>\d{1,2}(?::\d{2})?[ap]m)-(?:(?<endWeekday>Mon|Tue|Wed|Thu|Fri|Sat|Sun): )?(?<endTime>\d{1,2}(?::\d{2})?[ap]m)\)$/i;

/**
 * Fri: Oct 25-Sun: Oct 27 (Fri: 6pm-Sun: 1am)
 * Fri: Oct 2-Sun: Oct 3, 2027 (1pm)
 */
const MULTI_DAY_REGEX =
	/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun): (?<startDate>(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}(?:, \d{4})?)-(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun): (?<endDate>(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2}(?:, \d{4})?) \((?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun): )?(?<startTime>\d{1,2}(?::\d{2})?[ap]m)(?:-(?:(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun): )?(?<endTime>\d{1,2}(?::\d{2})?[ap]m))?\)$/i;

export function identifyDateFormat(dateString: string, now?: Date): string | undefined {
	const singleDayMatched = SINGLE_DAY_START_TIME_REGEX.exec(dateString);

	if (singleDayMatched) {
		if (!singleDayMatched.groups) {
			throw new TypeError(`No named capturing groups were extracted from single day date string: ${dateString}`);
		}

		return `${singleDayMatched.groups.date} ${singleDayMatched.groups.startTime}`;
	}

	const timeRange = START_END_TIME_REGEX.exec(dateString);

	if (timeRange) {
		if (!timeRange.groups?.date) {
			throw new TypeError(
				`No named capturing groups were extracted from single day end time date string: ${dateString}`,
			);
		}

		const { date, startTime, endWeekday, endTime } = timeRange.groups;
		if (!endWeekday) {
			return `${date} ${startTime} - ${endTime}`;
		}

		const start = parseDate(date, now);
		if (!start) {
			return undefined;
		}

		const endDay = parse(endWeekday, 'EEE', start).getDay();
		const days = (endDay - start.getDay() + 7) % 7;
		const end = addDays(start, days);
		return `${format(start, 'MMM d, yyyy')} ${startTime} - ${format(end, 'MMM d, yyyy')} ${endTime}`;
	}

	const multiDayMatched = MULTI_DAY_REGEX.exec(dateString);

	if (multiDayMatched) {
		if (!multiDayMatched.groups?.startDate || !multiDayMatched.groups.endDate) {
			throw new TypeError(`No named capturing groups were extracted from multi day date string: ${dateString}`);
		}

		const { startDate, startTime, endDate, endTime } = multiDayMatched.groups;
		// Chrono can assign the end year to both dates across New Year's.
		let start = startDate;
		if (!startDate.includes(',') && endDate.includes(',')) {
			const end = parse(endDate, 'MMM d, yyyy', now ?? new Date());
			if (parse(startDate, 'MMM d', end) > end) {
				start = `${startDate}, ${end.getFullYear() - 1}`;
			}
		}

		const range = `${start} ${startTime} - ${endDate}`;
		return endTime ? `${range} ${endTime}` : range;
	}

	return undefined;
}
