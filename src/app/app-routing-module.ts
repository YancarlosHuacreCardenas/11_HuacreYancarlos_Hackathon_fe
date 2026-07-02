import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { LoginComponent } from './features/auth/components/login/login';
import { ComprasListComponent } from './features/compras/components/compras-list/compras-list';
import { CustomerListComponent } from './features/customers/components/customer-list/customer-list';
import { SupplierListComponent } from './features/suppliers/components/supplier-list/supplier-list';
import { ProductSaleListComponent } from './features/productsale/components/productsale-list/productsale-list';
import { InsumosListComponent } from './features/insumos/components/insumos-list/insumos-list';
import { DashboardComponent } from './features/dashboards/components/dashboard-home/dashboard-home';
import { ReportesHomeComponent } from './features/reportes/components/reportes-home/reportes-home';
import { ConfiguracionHomeComponent } from './features/configuraciones/components/configuracion-home/configuracion-home';
import { OrderListComponent } from './features/pedidos/components/order-list/order-list';
import { EmployeeListComponent } from './features/employee/components/employee-list/employee-list';
import { ProduccionListComponent } from './features/produccion/components/produccion-list/produccion-list';
import { MovimientosListComponent } from './features/movimientos/components/movimientos-list/movimientos-list';

import { SaleListComponent } from './features/ventas/components/sale-list/sale-list';

const routes: Routes = [
  { path: 'login',            component: LoginComponent },
  { path: '',                 redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard',        component: DashboardComponent,        canActivate: [authGuard] },
  { path: 'pedidos',          component: OrderListComponent,         canActivate: [authGuard], data: { roles: ['Administrador', 'Gerente Operaciones'] } },
  { path: 'clientes',         component: CustomerListComponent,      canActivate: [authGuard], data: { roles: ['Administrador', 'Gerente Operaciones'] } },
  { path: 'proveedores',      component: SupplierListComponent,      canActivate: [authGuard], data: { roles: ['Administrador', 'Gerente Operaciones'] } },
  { path: 'productos-venta',  component: ProductSaleListComponent,   canActivate: [authGuard], data: { roles: ['Administrador', 'Responsable Inventario'] } },
  { path: 'insumos',          component: InsumosListComponent,       canActivate: [authGuard], data: { roles: ['Administrador', 'Responsable Inventario'] } },
  { path: 'compras',          component: ComprasListComponent,       canActivate: [authGuard], data: { roles: ['Administrador', 'Responsable Inventario'] } },
  { path: 'ventas',           component: SaleListComponent,          canActivate: [authGuard], data: { roles: ['Administrador', 'Gerente Operaciones'] } },
  { path: 'empleados',        component: EmployeeListComponent,      canActivate: [authGuard], data: { roles: ['Administrador'] } },
  { path: 'produccion',       component: ProduccionListComponent,    canActivate: [authGuard], data: { roles: ['Administrador', 'Responsable Inventario'] } },
  { path: 'movimientos',      component: MovimientosListComponent,   canActivate: [authGuard], data: { roles: ['Administrador', 'Responsable Inventario'] } },
  { path: 'reportes',         component: ReportesHomeComponent,      canActivate: [authGuard], data: { roles: ['Administrador'] } },
  { path: 'configuracion',    component: ConfiguracionHomeComponent, canActivate: [authGuard], data: { roles: ['Administrador'] } },
  { path: '**',               redirectTo: 'dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }



