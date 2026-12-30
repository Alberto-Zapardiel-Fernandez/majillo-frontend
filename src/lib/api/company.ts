import { get } from './client'

export type CompanySettings = {
  legalName: string
  tradeName: string
  taxIdentifier?: string
  email?: string
  phone?: string
  website?: string
  address?: string
  logoPath?: string
  fiscalCountryCode: string
  fiscalTerritory: string
  vatRegime: string
}

export function getCompanySettings() {
  return get<CompanySettings>('/company-settings')
}
