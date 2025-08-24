# Example Files

This directory contains **simple, educational templates** to help you understand the required data structure.

## 📋 data.csv.example

Minimal CSV showing all possible scenarios:

| tagId | name | migrate_to_ga4 | event_name |
|-------|------|---------|------------|
| 1 | Button Click Tracking | TRUE | button_click |
| 3 | Form Submit Event | TRUE | form_submit |
| 5 | Video Play Tracking | FALSE | video_play |
| 7 | Scroll Depth Event | **FALSE** | scroll_depth |
| 9 | Page View Tracking | TRUE | page_view |

**Shows examples of:**
- ✅ **Tags to migrate** (1, 3, 9)
- ❌ **Tags not marked for migration** (5, 7)
- 🚫 **Paused tags** are automatically excluded (checked in GTM container)

## 📄 input.json.example

Matching GTM container with **5 UA tags and their triggers**:

- **Tag 1** → Button clicks (✅ will migrate)
- **Tag 3** → Form submissions (✅ will migrate) 
- **Tag 5** → Video plays (❌ not marked for migration)
- **Tag 7** → Scroll depth (❌ not marked for migration)
- **Tag 9** → Page views (✅ will migrate)

**Shows examples of:**
- Event tracking tags (`TRACK_EVENT`)
- Pageview tags (`TRACK_PAGEVIEW`)
- Different trigger types (click, form, video, scroll, pageview)
- GTM variables ({{Click Text}}, {{Element}})
- Paused tag in GTM container (Tag 5 is paused in GTM)

## 🔧 Quick Setup

```bash
# Copy templates to create your data files
cp examples/data.csv.example data.csv
cp examples/input.json.example input.json

# Edit with your actual data
# Then run migration
npm start
```
