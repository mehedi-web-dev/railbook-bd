# RailBook BD — Train Search & Schedule Availability API Documentation

এই ডকুমেন্টে Phase 06-এর `GET /api/v1/search/trains` এন্ডপয়েন্ট, রুট ও শিডিউল ম্যাচিং লজিক, `Asia/Dhaka` টাইমজোন হ্যান্ডলিং, প্যাজিনেশন/সর্টিং এবং ডেমো ডেটা ও ভাড়ার সীমাবদ্ধতা বিস্তারিতভাবে দেওয়া হলো।

---

## 1. Search Endpoint

`GET /api/v1/search/trains`

### Query Parameters

| Parameter | Type | Required | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `from` | MongoDB `ObjectId` | Yes | — | Departure station ID (must be active) |
| `to` | MongoDB `ObjectId` | Yes | — | Destination station ID (must be active & `to !== from`) |
| `date` | `YYYY-MM-DD` | Yes | — | Journey date in `Asia/Dhaka` (cannot be in the past) |
| `passengers` | `integer (1–4)` | No | `1` | Number of passengers |
| `trainType` | `Intercity \| Mail \| Express \| Commuter \| Shuttle` | No | — | Filter by train type |
| `coachClass` | `AC_B \| AC_S \| Snigdha \| ...` | No | — | Filter by supported coach class |
| `page` | `integer (>= 1)` | No | `1` | Pagination page |
| `limit` | `integer (1–100)` | No | `10` | Results per page |
| `sortBy` | `departureTime \| arrivalTime \| journeyDuration` | No | `departureTime` | Sort field |
| `sortOrder` | `asc \| desc` | No | `asc` | Sort direction |

---

## 2. Route & Schedule Matching Logic

1. **Station Validation:** `from` ও `to` দুটোই বিদ্যমান ও `isActive: true` হতে হবে; একই স্টেশন হলে `400` রিটার্ন করে।
2. **Route Sequence Matching:** প্রতিটি active route-এর স্টেশন সিকোয়েন্স `[originStation, ...intermediateStations (sorted by sequence), destinationStation]`-এ `fromIndex < toIndex` হতে হবে।
3. **Schedule Matching:**
   - `Schedule.departureStation === from` এবং `Schedule.arrivalStation === to` হতে হবে (intermediate station-এর জন্য কোনো অনুমানভিত্তিক বা fake timing তৈরি করা হয় না)।
   - `Schedule.isActive === true` এবং `Train.isActive === true` হতে হবে।
   - `operatingDays`-এ `Asia/Dhaka` অনুযায়ী `date`-এর বার থাকতে হবে।
   - `effectiveFrom <= dayEnd (23:59:59.999+06:00)` এবং (`effectiveUntil === null` বা `effectiveUntil >= dayStart (00:00:00.000+06:00)`) হতে হবে।
4. **Overnight Journeys:** `arrivalTime < departureTime` হলে `isOvernight: true` চিহ্নিত করা হয়।

---

## 3. Date & Timezone Handling (`Asia/Dhaka`)

- সব তারিখ (`YYYY-MM-DD`) **Asia/Dhaka (UTC+6)** অনুযায়ী যাচাই ও রূপান্তর করা হয় (`Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dhaka' })` এবং `+06:00` offset)।
- ফলে সার্ভারের লোকাল টাইমজোন UTC হলেও তারিখের দিন পরিবর্তন (off-by-one) হয় না।

---

## 4. Response Structure

```json
{
  "success": true,
  "message": "Train search completed successfully",
  "data": {
    "items": [
      {
        "scheduleId": "...",
        "train": {
          "_id": "...",
          "name": "Sonar Bangla Express",
          "nameBn": "সোনার বাংলা এক্সপ্রেস",
          "trainNumber": "787",
          "trainType": "Intercity",
          "coachClasses": ["Snigdha", "F_Seat", "S_Chair"],
          "dataSource": "demo",
          "lastVerifiedAt": null
        },
        "departureTime": "07:00",
        "arrivalTime": "11:55",
        "journeyDuration": 295,
        "isOvernight": false,
        "dataSource": "demo",
        "scheduleVerified": false,
        "fare": null,
        "fareStatus": "UNAVAILABLE",
        "availabilityStatus": "CONFIRM_DURING_BOOKING",
        "coachSummary": { "coachCount": 1, "totalSeats": 8 }
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1,
      "hasNextPage": false,
      "hasPrevPage": false
    },
    "searchMeta": {
      "date": "2026-12-15",
      "operatingDay": "Tuesday",
      "timezone": "Asia/Dhaka",
      "passengers": 1
    }
  }
}
```

---

## 5. Limitations (Demo Data, Fare & Availability)

- **Demo Data:** বর্তমান সিড ডেটা `dataSource: "demo"` এবং `lastVerifiedAt: null` হিসেবে চিহ্নিত—এটি অফিশিয়াল বাংলাদেশ রেলওয়ে ডেটা নয়।
- **Fare:** ডাটাবেজে যাচাইকৃত ভাড়ার টেবিল না থাকায় `fare: null` ও `fareStatus: "UNAVAILABLE"` রিটার্ন করা হয়।
- **Seat Availability:** লাইভ সিট বুকিং/লকিং Phase 07-এর অংশ হওয়ায় `availabilityStatus: "CONFIRM_DURING_BOOKING"` রিটার্ন করা হয়; স্ট্যাটিক কোচ/সিট সংখ্যাকে লাইভ সিট প্রাপ্যতা হিসেবে দেখানো হয় না।
