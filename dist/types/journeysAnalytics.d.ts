import type { IdField } from './common.js';
import type { ListOptions } from './list.js';
export interface JourneyStatsInput {
    idField?: IdField;
    from?: string;
    to?: string;
    finalStepId?: string;
    stepMappings?: Array<{
        stepId: string;
        interactionId?: string;
        outcome?: string;
    }>;
}
export interface JourneyStatsResult {
    journeyId: string;
    totalEntered: number;
    currentlyActive?: number;
    completed?: number;
    exitedViaGoal?: number;
    lastUpdated: string;
    stepStats: Array<{
        stepId: string;
        entered: number;
        completed: number;
        pending: number;
    }>;
}
/** `journeysAnalytics.admin.recipients` options: the filters, the time window (`from` / `to`), plus `limit` and `cursor`. */
export interface JourneyStepRecipientsInput extends ListOptions {
    status?: 'entered' | 'completed' | 'pending';
    idField?: IdField;
    interactionId?: string;
    outcome?: string;
    from?: string;
    to?: string;
}
export interface JourneyFunnelReportInput {
    idField?: IdField;
    periodStart?: string;
    periodEnd?: string;
    stepMappings: Array<{
        stepId: string;
        interactionId?: string;
        outcome?: string;
    }>;
}
export interface JourneyFunnelReportResult {
    journeyId: string;
    periodStart: string | null;
    periodEnd: string | null;
    steps: Array<{
        stepId: string;
        enteredCount: number;
        completedCount: number;
        conversionRate: number;
        avgTimeToComplete: number | null;
    }>;
}
