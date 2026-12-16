import assert from 'node:assert/strict';
import test from 'node:test';
import { parseEventDate } from './date-parser.ts';

type TestCase = {
	input: string;
	region: string;

	expected: {
		start?: string;
		end?: string;
		timezone: string;
	};
};

const NOW = new Date('2024-10-01');

function assertTestCase(testCase: TestCase) {
	const { input: time, region, expected } = testCase;

	const output = parseEventDate(time, region, NOW);

	assert.equal(output?.start.toLocaleString(undefined, { timeZone: testCase.expected.timezone }), expected.start);
	assert.equal(output?.end?.toLocaleString(undefined, { timeZone: testCase.expected.timezone }), expected.end);
}

await test('parses dates with start and end time', () => {
	assertTestCase({
		input: 'Mon: Oct 21 (7:30pm-8:45pm)',
		region: 'BayArea',
		expected: {
			timezone: 'America/Los_Angeles',
			start: '10/21/2024, 7:30:00 PM',
			end: '10/21/2024, 8:45:00 PM',
		},
	});
});

await test('parses dates without end time', () => {
	assertTestCase({
		input: 'Mon: Oct 21 (8pm)',
		region: 'BayArea',
		expected: {
			timezone: 'America/Los_Angeles',
			start: '10/21/2024, 8:00:00 PM',
		},
	});
	assertTestCase({
		input: 'Mon: Oct 21 (8:30pm)',
		region: 'BayArea',
		expected: {
			timezone: 'America/Los_Angeles',
			start: '10/21/2024, 8:30:00 PM',
		},
	});
});

await test('parses multiple dates without an end time', () => {
	assertTestCase({
		input: 'Fri: Oct 2-Sun: Oct 3, 2027 (1pm)',
		region: 'LosAngeles',
		expected: {
			timezone: 'America/Los_Angeles',
			start: '10/2/2027, 1:00:00 PM',
		},
	});
});

await test('parses multiple dates', () => {
	assertTestCase({
		input: 'Fri: Oct 25-Sun: Oct 27 (Fri: 6pm-Sun: 1am)',
		region: 'BayArea',
		expected: {
			timezone: 'America/Los_Angeles',
			start: '10/25/2024, 6:00:00 PM',
			end: '10/27/2024, 1:00:00 AM',
		},
	});

	assertTestCase({
		input: 'Fri: Nov 29-Sun: Dec 1 (8pm-3:15am)',
		region: 'BayArea',
		expected: {
			timezone: 'America/Los_Angeles',
			start: '11/29/2024, 8:00:00 PM',
			end: '12/1/2024, 3:15:00 AM',
		},
	});
});

await test('parses dates in different timezones', () => {
	assertTestCase({
		input: 'Fri: Oct 25-Sun: Oct 27 (Fri: 6pm-Sun: 1am)',
		region: 'Texas',
		expected: {
			timezone: 'America/Denver',
			start: '10/25/2024, 6:00:00 PM',
			end: '10/27/2024, 1:00:00 AM',
		},
	});

	assertTestCase({
		input: 'Fri: Oct 25 (8pm)',
		region: 'Toronto',
		expected: {
			timezone: 'America/Toronto',
			start: '10/25/2024, 8:00:00 PM',
		},
	});
});

await test('infers the end date from weekday labels', () => {
	assertTestCase({
		input: 'Fri: Jun 4, 2027 (Fri: 7pm-Sun: 8am)',
		region: 'LosAngeles',
		expected: {
			timezone: 'America/Los_Angeles',
			start: '6/4/2027, 7:00:00 PM',
			end: '6/6/2027, 8:00:00 AM',
		},
	});
});

await test('uses the previous year when only the January end date has a year', () => {
	const now = new Date('2026-12-16');
	for (const time of ['7pm', '7pm-1am']) {
		const event = parseEventDate(`Thu: Dec 31-Fri: Jan 1, 2027 (${time})`, 'LosAngeles', now);
		assert.equal(event?.start.toISOString(), '2027-01-01T03:00:00.000Z');
		assert.equal(event?.end?.toISOString(), time === '7pm' ? undefined : '2027-01-01T09:00:00.000Z');
	}
});
