'use client';

import Link from 'next/link';
import { type ColumnDef } from '@tanstack/react-table';
import { MoreHorizontal } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { DataTable } from '@/components/data-table';
import { formatDate } from '@/lib/utils';

export interface UserRow {
  id: string;
  name: string;
  username: string;
  email: string | null;
  role: string;
  isActive: boolean;
  createdAt: Date | string;
}

const columns: ColumnDef<UserRow>[] = [
  {
    accessorKey: 'name',
    header: 'Nama',
    cell: ({ row }) => (
      <div>
        <div className="flex items-center gap-2">
          <span className="font-medium text-foreground">{row.original.name}</span>
          {!row.original.isActive && (
            <Badge variant="outline" className="border-destructive/40 text-xs text-destructive">
              Nonaktif
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground">@{row.original.username}</p>
      </div>
    ),
  },
  {
    accessorKey: 'email',
    header: 'Email',
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {row.original.email || '-'}
      </span>
    ),
  },
  {
    accessorKey: 'role',
    header: 'Peran',
    filterFn: 'equals',
    cell: ({ row }) => {
      const role = row.original.role;
      return (
        <Badge
          variant="outline"
          className={
            role === 'ADMIN'
              ? 'border-amber-500/40 text-amber-600 dark:text-amber-400'
              : role === 'DRIVER'
                ? 'border-primary/40 text-primary'
                : 'border-border text-muted-foreground'
          }
        >
          {role}
        </Badge>
      );
    },
  },
  {
    accessorKey: 'createdAt',
    header: 'Dibuat',
    cell: ({ row }) => (
      <span className="text-muted-foreground">
        {formatDate(row.original.createdAt)}
      </span>
    ),
  },
  {
    id: 'actions',
    header: () => <span className="sr-only">Aksi</span>,
    cell: ({ row }) => (
      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground"
              aria-label={`Aksi untuk ${row.original.name}`}
            >
              <MoreHorizontal className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem asChild>
              <Link href={`/dashboard/users/${row.original.id}/edit`}>Edit</Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href={`/dashboard/users/${row.original.id}/password`}>
                Ubah Password
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
  },
];

export function UsersTable({ data }: { data: UserRow[] }) {
  return (
    <DataTable
      columns={columns}
      data={data}
      searchPlaceholder="Cari nama, username, atau email..."
      filterColumn="role"
      filterLabel="Semua Peran"
      filterOptions={[
        { label: 'ADMIN', value: 'ADMIN' },
        { label: 'USER', value: 'USER' },
        { label: 'DRIVER', value: 'DRIVER' },
      ]}
      emptyTitle="Belum ada pengguna"
      emptyDescription="Tambahkan pengguna baru untuk memberikan akses ke sistem."
    />
  );
}
