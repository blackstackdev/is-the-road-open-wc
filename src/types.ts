export type RoadStatus = 'Open' | 'Partial' | 'Closed' | 'Planned'
export type Confidence = 'Confirmed' | 'Reviewed' | 'Unreviewed'
export type Lifecycle = 'live' | 'planned' | 'historical' | 'demo'
export type ViewMode = 'now' | 'weekend' | 'planned' | 'history'

export interface ProvenanceEvent { at: string; actor: string; event: string; detail: string }

export interface RoadNotice {
  id: string; road: string; route: string; segment: string; area: string; status: RoadStatus; start: string; startUnknown: boolean; startText?: string; end: string | null;
  endUnknown: boolean; endText?: string; cause: string; sourceId: string; sourceName: string; sourceUrl: string; publishedAt: string; lastVerified: string;
  confidence: Confidence; lifecycle: Lifecycle; coordinates: [number, number]; coordinateNote?: string; officialAlternative?: string; demo: boolean; fixtureNote: string; provenance: ProvenanceEvent[];
}

export interface OfficialSource {
  id: string; name: string; url: string; coverage: string; formats: string[];
  automation: 'manual-review' | 'bounded-html' | 'external-map'; note: string;
}

export interface NoticeFilters { query: string; area: string; status: RoadStatus[]; source: string; date: string; view: ViewMode }

export interface ReviewItem {
  id: string; filename: string; sourceFamily: string; method: 'html' | 'pdf-text' | 'image-ocr' | 'manual';
  state: 'Needs review' | 'Blocked' | 'Ready'; receivedAt: string; hash: string; extractedText: string;
  draft: Partial<RoadNotice>; ledger: ProvenanceEvent[];
  sourceId?: string; previousHash?: string | null; snapshotFile?: string; previousSnapshotFile?: string | null; changeSummary?: string;
}

export type SourceHealthState = 'fresh' | 'changed' | 'available' | 'error' | 'not-checked'
export interface SourceHealth {
  id: string; name: string; url: string; mode: 'content-hash' | 'availability-only'; cadenceHours: number; status: SourceHealthState; reviewRequired: boolean;
  lastCheckedAt?: string | null; lastSuccessfulAt?: string | null; nextCheckAt?: string | null; checkMode?: 'network' | 'offline-baseline'; message: string;
}
