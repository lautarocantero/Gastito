import { Box, Checkbox, FormControlLabel, MenuItem, TextField, Typography } from '@mui/material'
import Grid from '@mui/material/Grid2'
import { Controller } from 'react-hook-form'
import { AccountType, Currency, OwnerType } from '@/typings/domain/enums'
import { resolveAccountTypeLabel } from '@/utils/domain/resolveAccountTypeLabel'
import { MemberOwnerField } from '@/components/shared/MemberOwnerField'
import { NumberField } from '@/components/shared/NumberField'
import { FormSectionHeader } from '@/components/shared/FormSectionHeader'
import { parseAmountInput } from '@/utils/formatting/parseAmountInput'
import { useAppSelector } from '@/store/hooks'
import { selectAllAccounts } from '@/store/accounts/accountsSelectors'
import type { AccountFormFieldsProps } from '../typings/props'
import { useT } from '@/i18n'

const ACCOUNT_TYPES = [AccountType.BANK, AccountType.CASH, AccountType.CREDIT_CARD]
const SOURCE_ACCOUNT_TYPES = [AccountType.BANK, AccountType.CASH]

export function AccountFormFields({
  register,
  control,
  errors,
  selectedType,
  selectedOwnerType,
  selectedCurrency
}: AccountFormFieldsProps): React.JSX.Element {
  const t = useT()
  const allAccounts = useAppSelector(selectAllAccounts)
  const sourceAccountOptions = allAccounts.filter((account) =>
    SOURCE_ACCOUNT_TYPES.includes(account.type)
  )

  return (
    <Grid container spacing={3}>
      <Grid size={{ xs: 12, md: 6 }}>
        <Grid container spacing={3}>
          <Grid size={12}>
            <FormSectionHeader
              step={1}
              title={t('accounts.form.basicInfo')}
              subtitle={t('accounts.form.basicInfoSubtitle')}
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              label={t('accounts.form.name')}
              {...register('name')}
              error={Boolean(errors.name)}
              helperText={errors.name?.message && t(errors.name.message)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <TextField
              fullWidth
              label={t('accounts.form.type')}
              select
              {...register('type')}
              defaultValue={selectedType}
            >
              {ACCOUNT_TYPES.map((type) => (
                <MenuItem key={type} value={type}>
                  {resolveAccountTypeLabel(type)}
                </MenuItem>
              ))}
            </TextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
              {t('accounts.form.currency')}
            </Typography>
            <Box sx={{ display: 'flex', gap: 1.5 }}>
              {[
                { id: Currency.ARS, label: t('accounts.form.currencyARS') },
                { id: Currency.USD, label: t('accounts.form.currencyUSD') }
              ].map((option) => (
                <Box
                  key={option.id}
                  component="label"
                  sx={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 0.75,
                    px: 1.5,
                    py: 0.75,
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    border: '1px solid #e4d8c9'
                  }}
                >
                  <input
                    type="radio"
                    value={option.id}
                    {...register('currency')}
                    defaultChecked={selectedCurrency === option.id}
                  />
                  <span>{option.label}</span>
                </Box>
              ))}
            </Box>
          </Grid>
          <Grid size={{ xs: 12, sm: selectedOwnerType === OwnerType.MEMBER ? 6 : 12 }}>
            <TextField
              fullWidth
              label={t('accounts.form.owner')}
              select
              {...register('ownerType')}
              defaultValue={selectedOwnerType}
            >
              <MenuItem value={OwnerType.HOUSEHOLD}>Del hogar</MenuItem>
              <MenuItem value={OwnerType.MEMBER}>De un integrante</MenuItem>
            </TextField>
          </Grid>
          {selectedOwnerType === OwnerType.MEMBER && (
            <Grid size={{ xs: 12, sm: 6 }}>
              <Controller
                name="ownerId"
                control={control}
                render={({ field }) => (
                  <MemberOwnerField
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    error={Boolean(errors.ownerId)}
                    helperText={errors.ownerId?.message && t(errors.ownerId.message)}
                  />
                )}
              />
            </Grid>
          )}
        </Grid>
      </Grid>

      <Grid size={{ xs: 12, md: 6 }}>
        <Grid container spacing={3}>
          <Grid size={12}>
            <FormSectionHeader
              step={2}
              title={t('accounts.form.details')}
              subtitle={t('accounts.form.detailsSubtitle')}
            />
          </Grid>
          {selectedType === AccountType.CREDIT_CARD ? (
            <>
              <Grid size={12}>
                <Controller
                  name="sourceAccountId"
                  control={control}
                  render={({ field }) => (
                    <TextField
                      fullWidth
                      label={t('accounts.form.sourceAccount')}
                      select
                      value={field.value ?? ''}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      error={Boolean(errors.sourceAccountId)}
                      helperText={
                        t(errors.sourceAccountId?.message ?? 'accounts.form.sourceAccountHelp')
                      }
                    >
                      {sourceAccountOptions.map((account) => (
                        <MenuItem key={account.id} value={account.id}>
                          {account.name}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <NumberField
                  fullWidth
                  label={t('accounts.form.creditLimit')}
                  {...register('creditLimit', { setValueAs: parseAmountInput })}
                  error={Boolean(errors.creditLimit)}
                  helperText={errors.creditLimit?.message && t(errors.creditLimit.message)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <NumberField
                  fullWidth
                  label={t('accounts.form.usedAmount')}
                  {...register('usedAmount', { setValueAs: parseAmountInput })}
                  error={Boolean(errors.usedAmount)}
                  helperText={
                    t(errors.usedAmount?.message ?? 'accounts.form.usedAmountHelp')
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <NumberField
                  fullWidth
                  label={t('accounts.form.closingDay')}
                  {...register('closingDay', { setValueAs: parseAmountInput })}
                  error={Boolean(errors.closingDay)}
                  helperText={errors.closingDay?.message && t(errors.closingDay.message)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <NumberField
                  fullWidth
                  label={t('accounts.form.dueDay')}
                  {...register('dueDay', { setValueAs: parseAmountInput })}
                  error={Boolean(errors.dueDay)}
                  helperText={errors.dueDay?.message && t(errors.dueDay.message)}
                />
              </Grid>
              <Grid size={12}>
                <Controller
                  name="closingDayStartsNextCycle"
                  control={control}
                  render={({ field }) => (
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={Boolean(field.value)}
                          onChange={(event) => field.onChange(event.target.checked)}
                        />
                      }
                      label={t('accounts.form.closingDayNextCycle')}
                    />
                  )}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <NumberField
                  fullWidth
                  label={t('accounts.form.nextClosingDay')}
                  {...register('nextClosingDay', { setValueAs: parseAmountInput })}
                  error={Boolean(errors.nextClosingDay)}
                  helperText={
                    t(errors.nextClosingDay?.message ?? 'accounts.form.nextClosingDayHelp')
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <NumberField
                  fullWidth
                  label={t('accounts.form.nextDueDay')}
                  {...register('nextDueDay', { setValueAs: parseAmountInput })}
                  error={Boolean(errors.nextDueDay)}
                  helperText={
                    t(errors.nextDueDay?.message ?? 'accounts.form.nextDueDayHelp')
                  }
                />
              </Grid>
            </>
          ) : (
            <Grid size={{ xs: 12, sm: 6 }}>
              <NumberField
                fullWidth
                label={t('accounts.form.balance')}
                {...register('balance', { setValueAs: parseAmountInput })}
                error={Boolean(errors.balance)}
                helperText={errors.balance?.message && t(errors.balance.message)}
              />
            </Grid>
          )}
          <Grid size={{ xs: 12, sm: 6 }}>
            <Controller
              name="color"
              control={control}
              render={({ field }) => (
                <Box>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ display: 'block', mb: 0.5 }}
                  >
                    {t('accounts.form.color')}
                  </Typography>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <Box
                      component="input"
                      type="color"
                      value={field.value ?? '#7a4a23'}
                      onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                        field.onChange(event.target.value)
                      }
                      sx={{
                        width: 44,
                        height: 44,
                        padding: 0,
                        border: '1px solid #e4d8c9',
                        cursor: 'pointer',
                        backgroundColor: 'transparent'
                      }}
                    />
                    <Typography variant="body2" color="text.secondary">
                      {t('accounts.form.colorHelp')}
                    </Typography>
                  </Box>
                </Box>
              )}
            />
          </Grid>
          <Grid size={12}>
            <TextField
              fullWidth
              label={t('accounts.form.contextPhrase')}
              placeholder={t('accounts.form.contextPhrasePlaceholder')}
              {...register('contextPhrase')}
            />
          </Grid>
        </Grid>
      </Grid>
    </Grid>
  )
}
