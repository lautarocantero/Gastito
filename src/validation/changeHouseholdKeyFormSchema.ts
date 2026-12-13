import * as yup from 'yup'

export const changeHouseholdKeyFormSchema = yup.object({
  currentKey: yup.string().required('validation.currentKeyRequired'),
  newKey: yup
    .string()
    .required('validation.newKeyRequired')
    .min(4, 'validation.keyTooShort')
    .max(10, 'validation.keyTooLong'),
  confirmNewKey: yup
    .string()
    .required('validation.confirmKeyRequired')
    .oneOf([yup.ref('newKey')], 'validation.keysDontMatch')
})
