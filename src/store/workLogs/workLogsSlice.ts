import { createEntityAdapter, createSlice } from '@reduxjs/toolkit'
import type { WorkLog } from '@/typings/domain/types'

const workLogsAdapter = createEntityAdapter<WorkLog>()

const workLogsSlice = createSlice({
  name: 'workLogs',
  initialState: workLogsAdapter.getInitialState(),
  reducers: {
    hydrateWorkLogs: workLogsAdapter.setAll,
    addWorkLog: workLogsAdapter.addOne,
    removeWorkLog: workLogsAdapter.removeOne
  }
})

export const { hydrateWorkLogs, addWorkLog, removeWorkLog } = workLogsSlice.actions
export const workLogsReducer = workLogsSlice.reducer
export const workLogsSelectors = workLogsAdapter.getSelectors()
