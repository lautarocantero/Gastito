import type { RootState } from '@/store'
import type { WorkLog } from '@/typings/domain/types'
import { workLogsSelectors } from './workLogsSlice'

export const selectAllWorkLogs = (state: RootState): WorkLog[] =>
  workLogsSelectors.selectAll(state.workLogs)
