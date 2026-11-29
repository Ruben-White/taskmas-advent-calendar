# Taskmas Advent Calendar Refactoring

## Overview
This refactoring introduces improved date navigation, debug mode via URL parameters, and placeholder UI for unavailable dates.

## New Features

### 1. Date Navigation with DD-MM-YYYY Format
Users can now navigate to specific dates using query parameters:

- **Format**: `?date=DD-MM-YYYY`
- **Example**: `?date=12-12-2026`
- **Behavior**: 
  - Valid dates between Dec 1-24, 2026 show the full task with open envelope
  - Future dates (after Dec 24) show placeholder message: "Your next letter arrives on December 1, 2026."
  - Past dates (before Dec 1) show placeholder message: "That letter has already been sent."
  - Invalid dates are silently ignored; the app defaults to today

### 2. Debug Mode via Query Parameter
Developers can test specific dates without modifying the system date:

- **Format**: `?debug=DD-MM-YYYY`
- **Example**: `?debug=15-12-2026`
- **Priority**: Debug mode overrides query date and system date
- **Console Warning**: Invalid debug dates log a warning but don't break the app

### 3. Placeholder UI
Different content is displayed based on date availability:

- **Available (Dec 1-24, 2026)**: Full task display with envelope and seal
- **Future (After Dec 24)**: "Merry Taskmas! Your next letter arrives on December 1, 2026."
- **Past (Before Dec 1)**: "Merry Taskmas! That letter has already been sent."
- **Waiting (Before Dec 1, today)**: "Merry Taskmas! Your first letter arrives on December 1, 2026."

### 4. Improved Share Links
Share links now use the new date format:

- **Old format**: `?day=12` (day number only)
- **New format**: `?date=12-12-2026` (full DD-MM-YYYY format)
- **Benefit**: Makes it clear which date is being shared

## Implementation Details

### advent.js
Added two new functions:

```javascript
export function parseQueryDate(value)
// Parses DD-MM-YYYY format strings into Date objects
// Returns null if format is invalid

export function getEffectiveDate(currentDate, debugDate, queryDate)
// Returns the appropriate date based on priority:
// 1. debugDate (if provided)
// 2. queryDate (if provided)
// 3. currentDate (fallback)
```

### app.js
Key changes:

- **queryDate variable**: Stores the date from ?date parameter
- **debugDate variable**: Stores the date from ?debug parameter
- **getDisplayDate()**: Returns the effective date to use
- **isDateAvailable()**: Checks if a date is in the Dec 1-24 range
- **isDatePast()**: Checks if a date is before Dec 1, 2026
- **isDateFuture()**: Checks if a date is after Dec 24, 2026
- **setupUrlParameters()**: Parses URL query parameters
- **refreshDate()**: Updated to handle placeholder UI

### index.html
Changes:

- Added placeholder section for unavailable dates
- Removed debug panel from calendar dialog
- Updated button IDs and labels

## Testing

### Manual Test Cases

#### Test 1: Navigate to Dec 12, 2026
```
URL: ?date=12-12-2026
Expected: Shows Dec 12 task with open envelope
```

#### Test 2: Navigate to past date
```
URL: ?date=20-11-2026
Expected: Shows placeholder "That letter has already been sent."
```

#### Test 3: Navigate to future date
```
URL: ?date=25-12-2026
Expected: Shows placeholder "Your next letter arrives on December 1, 2026."
```

#### Test 4: Debug mode override
```
URL: ?date=12-12-2026&debug=15-12-2026
Expected: Shows Dec 15 task (debug takes priority)
```

#### Test 5: Invalid date format
```
URL: ?date=12-12-26
Expected: Defaults to today, console warning about invalid format
```

#### Test 6: Share button
```
Steps:
1. Navigate to Dec 12: ?date=12-12-2026
2. Open the envelope
3. Click Share
Expected: Share link contains ?date=12-12-2026
```

#### Test 7: Calendar navigation
```
Steps:
1. Navigate to Dec 12: ?date=12-12-2026
2. Click Calendar
Expected: Day 12 is selected and highlighted
Expected: Locked days show "not yet available"
```

#### Test 8: Day navigation
```
Steps:
1. Navigate to Dec 12: ?date=12-12-2026
2. Click next day arrow
Expected: Advances to Dec 13 and shows that task
```

## Browser Compatibility

The refactoring maintains compatibility with:
- All modern browsers (Chrome, Firefox, Safari, Edge)
- Mobile browsers
- Browsers with reduced motion preference
- Browsers without native share API (falls back to WhatsApp)

## Date Format Rationale

**DD-MM-YYYY** was chosen for query parameters because:
- More readable than ISO format in URLs
- Easy to type manually for testing
- Familiar to international users
- Consistent with the debug date format in development

## Backward Compatibility

The refactoring removes the `?debug=1` toggle in favor of `?debug=DD-MM-YYYY`. This is a breaking change for the debug workflow, but:
- Debug mode was not documented as a public feature
- The new format is more powerful (can test any date)
- The debug panel is removed from the UI

## Future Enhancements

Potential improvements:
- Add a "copy to clipboard" option in addition to share
- Allow navigation with keyboard arrow keys
- Add a date picker dialog
- Persist the debug date in localStorage during development
