import { Navigate, createBrowserRouter } from 'react-router-dom'
import PanelLayout from '../layouts/PanelLayout'
import PublicLayout from '../layouts/PublicLayout'
import NotFound from '../pages/errors/NotFound'
import RouteError from '../pages/errors/RouteError'
import { EXTRA_ROUTES } from '../components/layout/siteNav'
import { ROLES, ROUTES } from '../utils/constants'
import GuestRoute from './GuestRoute'
import { page } from './lazyPage'
import Root from './Root'
import PrivateRoute from './PrivateRoute'
import RoleRoute from './RoleRoute'

export const routes = [
  {
    element: <Root />,
    errorElement: <RouteError />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { index: true, lazy: page(() => import('../pages/public/Home')) },
          { path: ROUTES.VEHICLES.slice(1), lazy: page(() => import('../pages/public/Vehicles')) },
          { path: `${ROUTES.VEHICLES.slice(1)}/:id`, lazy: page(() => import('../pages/public/VehicleDetail')) },
          { path: EXTRA_ROUTES.CAMPAIGNS.slice(1), lazy: page(() => import('../pages/public/Campaigns')) },
          { path: EXTRA_ROUTES.BRANCHES.slice(1), lazy: page(() => import('../pages/public/Branches')) },
          { path: EXTRA_ROUTES.CORPORATE.slice(1), lazy: page(() => import('../pages/public/Corporate')) },
          { path: ROUTES.OWNER_PROGRAM.slice(1), lazy: page(() => import('../pages/public/OwnerProgram')) },
          { path: ROUTES.ABOUT.slice(1), lazy: page(() => import('../pages/static/About')) },
          { path: ROUTES.CONTACT.slice(1), lazy: page(() => import('../pages/static/Contact')) },
          { path: ROUTES.FAQ.slice(1), lazy: page(() => import('../pages/static/Faq')) },
          { path: ROUTES.TERMS.slice(1), lazy: page(() => import('../pages/static/LegalPages'), 'Terms') },
          { path: ROUTES.KVKK.slice(1), lazy: page(() => import('../pages/static/LegalPages'), 'Kvkk') },
          { path: ROUTES.PRIVACY.slice(1), lazy: page(() => import('../pages/static/LegalPages'), 'Privacy') },
          { path: ROUTES.FORBIDDEN.slice(1), element: <Navigate to="/" replace /> },
          ...(import.meta.env.DEV ? [{ path: '_ui', lazy: page(() => import('../pages/dev/UiKit')) }] : []),

          {
            element: <GuestRoute />,
            children: [
              { path: ROUTES.LOGIN.slice(1), lazy: page(() => import('../pages/auth/Login')) },
              { path: ROUTES.REGISTER.slice(1), lazy: page(() => import('../pages/auth/Register')) },
              { path: ROUTES.LOGIN_CODE.slice(1), lazy: page(() => import('../pages/auth/LoginCode')) },
              { path: ROUTES.VERIFY_EMAIL.slice(1), lazy: page(() => import('../pages/auth/VerifyEmail')) },
              { path: ROUTES.FORGOT_PASSWORD.slice(1), lazy: page(() => import('../pages/auth/ForgotPassword')) },
            ],
          },

          {
            element: <PrivateRoute />,
            children: [
              { path: ROUTES.PROFILE.slice(1), lazy: page(() => import('../pages/account/Profile')) },
              {
                element: <RoleRoute roles={[ROLES.CUSTOMER]} />,
                children: [
                  { path: 'rezervasyon/:aracId', lazy: page(() => import('../pages/account/Booking')) },
                  { path: ROUTES.MY_RESERVATIONS.slice(1), lazy: page(() => import('../pages/account/MyReservations')) },
                  { path: 'hesabim/rezervasyonlar/:id', lazy: page(() => import('../pages/account/MyReservationDetail')) },
                ],
              },
            ],
          },

          { path: '*', element: <NotFound /> },
        ],
      },

      {
        element: <PrivateRoute />,
        children: [
          {
            element: <RoleRoute roles={[ROLES.STAFF, ROLES.ADMIN]} />,
            children: [
              {
                element: <PanelLayout section="staff" />,
                children: [
                  { path: ROUTES.STAFF.slice(1), lazy: page(() => import('../pages/staff/StaffPages'), 'Dashboard') },
                  { path: ROUTES.STAFF_PENDING.slice(1), lazy: page(() => import('../pages/staff/StaffPages'), 'Pending') },
                  { path: ROUTES.STAFF_OPERATIONS.slice(1), lazy: page(() => import('../pages/staff/StaffPages'), 'Operations') },
                ],
              },
            ],
          },

          {
            element: <RoleRoute roles={[ROLES.MANAGER]} />,
            children: [
              {
                element: <PanelLayout section="manager" />,
                children: [
                  { path: ROUTES.MANAGER.slice(1), lazy: page(() => import('../pages/manager/ManagerDashboard')) },
                  { path: ROUTES.MANAGER_RESERVATIONS.slice(1), lazy: page(() => import('../pages/manager/ManagerReservations')) },
                  { path: ROUTES.MANAGER_MESSAGES.slice(1), lazy: page(() => import('../pages/manager/ManagerMessages')) },
                  { path: ROUTES.MANAGER_APPLICATIONS.slice(1), lazy: page(() => import('../pages/manager/ManagerApplications')) },
                ],
              },
            ],
          },

          {
            element: <RoleRoute roles={[ROLES.OWNER]} />,
            children: [
              {
                element: <PanelLayout section="owner" />,
                children: [
                  { path: ROUTES.OWNER.slice(1), lazy: page(() => import('../pages/owner/OwnerPages'), 'Dashboard') },
                  { path: ROUTES.OWNER_APPLICATIONS.slice(1), lazy: page(() => import('../pages/owner/OwnerPages'), 'Applications') },
                  { path: ROUTES.OWNER_NEW_APPLICATION.slice(1), lazy: page(() => import('../pages/owner/OwnerPages'), 'NewApplication') },
                  { path: ROUTES.OWNER_RENTALS.slice(1), lazy: page(() => import('../pages/owner/OwnerPages'), 'Rentals') },
                ],
              },
            ],
          },

          {
            element: <RoleRoute roles={[ROLES.ADMIN]} />,
            children: [
              {
                element: <PanelLayout section="admin" />,
                children: [
                  { path: ROUTES.ADMIN.slice(1), lazy: page(() => import('../pages/admin/AdminPages'), 'Dashboard') },
                  { path: ROUTES.ADMIN_VEHICLES.slice(1), lazy: page(() => import('../pages/admin/AdminCatalog'), 'Vehicles') },
                  { path: ROUTES.ADMIN_CATEGORIES.slice(1), lazy: page(() => import('../pages/admin/AdminCatalog'), 'Categories') },
                  { path: ROUTES.ADMIN_BRANCHES.slice(1), lazy: page(() => import('../pages/admin/AdminCatalog'), 'Branches') },
                  { path: ROUTES.ADMIN_EXTRAS.slice(1), lazy: page(() => import('../pages/admin/AdminCatalog'), 'Extras') },
                  { path: ROUTES.ADMIN_COUPONS.slice(1), lazy: page(() => import('../pages/admin/AdminCatalog'), 'Coupons') },
                  { path: ROUTES.ADMIN_RESERVATIONS.slice(1), lazy: page(() => import('../pages/admin/AdminPages'), 'Reservations') },
                  { path: ROUTES.ADMIN_USERS.slice(1), lazy: page(() => import('../pages/admin/AdminPages'), 'Users') },
                  { path: ROUTES.ADMIN_REVIEWS.slice(1), lazy: page(() => import('../pages/admin/AdminPages'), 'Reviews') },
                  { path: ROUTES.ADMIN_MESSAGES.slice(1), lazy: page(() => import('../pages/admin/AdminPages'), 'Messages') },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]

export const createRouter = () => createBrowserRouter(routes)
