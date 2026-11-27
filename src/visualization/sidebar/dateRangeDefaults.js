import moment from 'moment'

export const defaultDateRange = () => ({
    startDate: moment().subtract(1, 'month').format('YYYY-MM-DD'),
    endDate: moment().subtract(1, 'day').format('YYYY-MM-DD')
})
