import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BusinessFormModal from '@/components/BusinessFormModal/BusinessFormModal'
import JobFormModal from '@/components/JobFormModal/JobFormModal'
import PlacementRow from '@/components/PlacementRow/PlacementRow'
import Topbar from '@/components/Topbar/Topbar'
import { sortPlacementsByPage } from '@/constants/ads'
import SecurityPage from '@/pages/SecurityPage/SecurityPage'
import * as adOpsHooks from '@/hooks/useAdOps'
import * as authHooks from '@/hooks/useAuth'
import * as businessHooks from '@/hooks/useAdminBusinesses'
import * as jobHooks from '@/hooks/useAdminJobs'

function wrap(ui: React.ReactElement, initialPath = '/') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={[initialPath]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('SecurityPage', () => {
  it('هشدار الزام 2FA را برای مدیر بدون 2FA نشان می‌دهد و برای کاربر دارای 2FA پنهان می‌کند', () => {
    vi.spyOn(authHooks, 'useCurrentUser').mockReturnValue({
      data: {
        id: '1',
        email: 'admin@hamvatan.se',
        displayName: 'مدیر',
        role: 'admin',
        twoFactorEnabled: false,
      },
    } as never)
    vi.spyOn(authHooks, 'useTwoFactorRequired').mockReturnValue(true)

    const { unmount } = wrap(<SecurityPage />, '/security')
    expect(screen.getByRole('heading', { name: 'امنیت حساب' })).toBeInTheDocument()
    expect(
      screen.getByText(/ابتدا باید ورود دومرحله‌ای \(2FA\) حساب خود را فعال کنید/),
    ).toBeInTheDocument()
    unmount()

    vi.spyOn(authHooks, 'useCurrentUser').mockReturnValue({
      data: {
        id: '1',
        email: 'admin@hamvatan.se',
        displayName: 'مدیر',
        role: 'admin',
        twoFactorEnabled: true,
      },
    } as never)
    wrap(<SecurityPage />, '/security')
    expect(
      screen.queryByText(/ابتدا باید ورود دومرحله‌ای \(2FA\) حساب خود را فعال کنید/),
    ).not.toBeInTheDocument()
  })
})

describe('Topbar security navigation', () => {
  it('با کلیک روی دکمه امنیت به صفحه /security می‌رود', () => {
    vi.spyOn(authHooks, 'useAuth').mockReturnValue({
      user: { id: '1', email: 'a@b.se', displayName: 'مدیر', role: 'admin' },
      isLoading: false,
      isAuthenticated: true,
    } as never)
    vi.spyOn(authHooks, 'useLogout').mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as never)
    vi.spyOn(adOpsHooks, 'useAdminSearch').mockReturnValue({
      data: { results: [] },
      isPending: false,
    } as never)

    wrap(
      <Routes>
        <Route path="/" element={<Topbar />} />
        <Route path="/security" element={<div>صفحه امنیت باز شد</div>} />
      </Routes>,
      '/',
    )
    fireEvent.click(screen.getByRole('button', { name: 'امنیت' }))
    expect(screen.getByText('صفحه امنیت باز شد')).toBeInTheDocument()
  })
})

describe('BusinessFormModal advanced fields', () => {
  it('فیلدهای تکمیلی آدرس، ساعات کاری، مپ، اینستاگرام و تلگرام را ذخیره می‌کند', () => {
    const createMutate = vi.fn()
    vi.spyOn(businessHooks, 'useCreateBusiness').mockReturnValue({
      mutate: createMutate,
      isPending: false,
      error: null,
    } as never)
    vi.spyOn(businessHooks, 'useUpdateBusiness').mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as never)
    vi.spyOn(businessHooks, 'useUploadBusinessLogo').mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    } as never)

    wrap(
      <BusinessFormModal
        open
        business={null}
        options={{
          categories: [{ id: '1', slug: 'restaurant', name: 'رستوران' }],
          cities: [{ id: '1', slug: 'stockholm', name: 'استکهلم' }],
        }}
        onClose={vi.fn()}
      />,
    )

    fireEvent.change(screen.getByLabelText(/نام کسب‌وکار/), { target: { value: 'کافه تست' } })
    fireEvent.change(screen.getByLabelText(/آدرس/), { target: { value: 'Drottninggatan 1' } })
    fireEvent.change(screen.getByLabelText(/ساعات کاری/), { target: { value: '09-18' } })
    fireEvent.change(screen.getByLabelText(/Google Maps/), {
      target: { value: 'https://maps.google.com/?q=stockholm' },
    })
    fireEvent.change(screen.getByLabelText(/اینستاگرام/), {
      target: { value: 'https://instagram.com/cafetest' },
    })
    fireEvent.change(screen.getByLabelText(/تلگرام/), {
      target: { value: 'https://t.me/cafetest' },
    })

    fireEvent.click(screen.getByRole('button', { name: 'ذخیره کسب‌وکار' }))
    expect(createMutate).toHaveBeenCalledTimes(1)
    expect(createMutate.mock.calls[0][0]).toMatchObject({
      name: 'کافه تست',
      address: 'Drottninggatan 1',
      openingHours: '09-18',
      mapsUrl: 'https://maps.google.com/?q=stockholm',
      instagramUrl: 'https://instagram.com/cafetest',
      telegramUrl: 'https://t.me/cafetest',
    })
  })
})

describe('JobFormModal contactPhone & sendPush', () => {
  it('تغییر شماره تماس و تیک ارسال پوش نوتیفیکیشن را در فرم آگهی کاری ثبت می‌کند', () => {
    const createMutate = vi.fn()
    vi.spyOn(jobHooks, 'useCreateJob').mockReturnValue({
      mutate: createMutate,
      isPending: false,
      error: null,
    } as never)
    vi.spyOn(jobHooks, 'useUpdateJob').mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
      error: null,
    } as never)

    wrap(
      <JobFormModal
        open
        item={null}
        options={{
          categories: [{ slug: 'it', label: 'فناوری' }],
          cities: [{ slug: 'stockholm', label: 'استکهلم' }],
        }}
        onClose={vi.fn()}
      />,
    )
    fireEvent.change(screen.getByLabelText(/عنوان آگهی/), { target: { value: 'توسعه‌دهنده فرانت' } })
    fireEvent.change(screen.getByLabelText(/نام کارفرما/), { target: { value: 'شرکت تست' } })
    fireEvent.change(screen.getByLabelText(/دسته شغلی/), { target: { value: 'it' } })
    fireEvent.change(screen.getByLabelText(/توضیحات آگهی/), {
      target: { value: 'توضیحات کامل موقعیت شغلی برای تست فرم آگهی کاری' },
    })
    fireEvent.change(screen.getByLabelText(/شماره تماس/), { target: { value: '+46701234567' } })
    fireEvent.change(screen.getByLabelText(/وضعیت/), { target: { value: 'active' } })
    fireEvent.click(screen.getByLabelText(/ارسال پوش نوتیفیکیشن/))
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره آگهی' }))

    expect(createMutate).toHaveBeenCalledTimes(1)
    expect(createMutate.mock.calls[0][0]).toMatchObject({
      contactPhone: '+46701234567',
      sendPush: true,
    })
  })
})

describe('PlacementRow edge cases & sortPlacementsByPage', () => {
  it('پاک کردن قیمت به null و مقادیر نامعتبر قیمت ماهانه را مدیریت می‌کند', () => {
    const onSave = vi.fn()
    render(
      <table>
        <tbody>
          <PlacementRow
            placement={{
              code: 'news-top',
              label: 'بالای اخبار',
              maxItems: 2,
              isActive: true,
              liveAds: 0,
              totalAds: 0,
              basePrice: null,
              monthlyPrice: null,
              waiting: 0,
              imageRules: {},
            }}
            saving={false}
            onSave={onSave}
          />
        </tbody>
      </table>,
    )

    const monthly = screen.getByLabelText('قیمت ماهانه بالای اخبار')
    fireEvent.change(monthly, { target: { value: '999999999' } })
    expect(screen.getByRole('button', { name: 'ذخیره' })).toBeDisabled()

    fireEvent.change(monthly, { target: { value: '3500' } })
    fireEvent.click(screen.getByRole('button', { name: 'ذخیره' }))
    expect(onSave).toHaveBeenCalledWith({ monthlyPrice: 3500 })
  })

  it('جایگاه‌های ناشناخته را بر اساس الفبا مرتب می‌کند', () => {
    const sorted = sortPlacementsByPage([{ code: 'z-custom' }, { code: 'a-custom' }, { code: 'home-hero' }])
    expect(sorted.map((item) => item.code)).toEqual(['home-hero', 'a-custom', 'z-custom'])
  })
})
