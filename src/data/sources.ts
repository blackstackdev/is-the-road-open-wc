import type { OfficialSource } from '../types'

export const officialSources: OfficialSource[] = [
  { id: 'wcg-infrastructure', name: 'Western Cape Government — Infrastructure', url: 'https://www.westerncape.gov.za/infrastructure/article/western-cape-road-closures-due-storm', coverage: 'Provincial road updates, often published as dated image summaries by district.', formats: ['HTML', 'Images'], automation: 'manual-review', note: 'Image-derived records require rendered-source review before publication.' },
  { id: 'i-traffic', name: 'i-TRAFFIC South Africa', url: 'https://www.i-traffic.co.za/map', coverage: 'Freeway Management System coverage areas; not a complete provincial road register.', formats: ['Interactive map'], automation: 'external-map', note: 'Linked as an operational source; unsupported scraping is not performed.' },
  { id: 'myciti', name: 'MyCiTi planned service disruptions', url: 'https://www.myciti.org.za/en/timetables/planned-service-disruptions/', coverage: 'Planned MyCiTi service disruptions in Cape Town.', formats: ['HTML'], automation: 'bounded-html', note: 'Transit disruptions are normalized separately from road-closure claims.' },
  { id: 'sanral', name: 'SANRAL', url: 'https://www.nra.co.za/', coverage: 'National road authority notices and source routing.', formats: ['HTML', 'PDF'], automation: 'manual-review', note: 'A canonical notice URL must be attached during review.' },
  { id: 'city-cape-town', name: 'City of Cape Town', url: 'https://www.capetown.gov.za/', coverage: 'City notices, event advisories, roadworks pages and PDFs.', formats: ['HTML', 'PDF'], automation: 'manual-review', note: 'Individual notice documents are reviewed and cited; the homepage is a source-family entry only.' },
]
