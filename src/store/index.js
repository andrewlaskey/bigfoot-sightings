import { createStore } from 'vuex'
import records from './records.js'

export default createStore({
  modules: {
    records
  },
  strict: import.meta.env.DEV
})
