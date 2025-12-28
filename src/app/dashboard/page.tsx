'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/lib/auth-store';
import {
  projectsService,
  blogService,
  servicesService,
  contactService,
  clientsService,
  teamService,
} from '@/lib/api-services';
import { FolderKanban, BookOpen, Briefcase, MessageSquare, Users, UserCircle } from 'lucide-react';

export default function DashboardPage() {
  const { user } = useAuthStore();
  const router = useRouter();
  const [stats, setStats] = useState({
    projects: 0,
    blog: 0,
    services: 0,
    contacts: 0,
    clients: 0,
    team: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const [projects, blog, services, contacts, clients, team] = await Promise.all([
          projectsService.getAll({ page: 1, limit: 1 }).catch(() => ({ total: 0 })),
          blogService.getAll({ page: 1, limit: 1 }).catch(() => ({ total: 0 })),
          servicesService.getAll({ page: 1, limit: 1 }).catch(() => ({ total: 0 })),
          contactService.getAll().catch(() => []),
          clientsService.getAll().catch(() => []),
          teamService.getAll().catch(() => []),
        ]);

        setStats({
          projects: projects.total || 0,
          blog: blog.total || 0,
          services: services.total || 0,
          contacts: Array.isArray(contacts) ? contacts.length : 0,
          clients: Array.isArray(clients) ? clients.length : 0,
          team: Array.isArray(team) ? team.length : 0,
        });
      } catch (error) {
        console.error('Error fetching stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, []);

  const statCards = [
    { name: 'Projects', value: stats.projects, icon: FolderKanban, href: '/dashboard/projects', color: 'bg-blue-500' },
    { name: 'Blog Posts', value: stats.blog, icon: BookOpen, href: '/dashboard/blog', color: 'bg-green-500' },
    { name: 'Services', value: stats.services, icon: Briefcase, href: '/dashboard/services', color: 'bg-purple-500' },
    { name: 'Contacts', value: stats.contacts, icon: MessageSquare, href: '/dashboard/contact', color: 'bg-yellow-500' },
    { name: 'Clients', value: stats.clients, icon: Users, href: '/dashboard/clients', color: 'bg-indigo-500' },
    { name: 'Team', value: stats.team, icon: UserCircle, href: '/dashboard/team', color: 'bg-pink-500' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-gray-600">Welcome back, {user?.name}!</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <button
                key={stat.name}
                onClick={() => router.push(stat.href)}
                className="bg-white overflow-hidden shadow rounded-lg hover:shadow-md transition-shadow text-left"
              >
                <div className="p-5">
                  <div className="flex items-center">
                    <div className={`flex-shrink-0 ${stat.color} p-3 rounded-lg`}>
                      <Icon className="h-6 w-6 text-white" />
                    </div>
                    <div className="ml-5 flex-1">
                      <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
                      <div className="text-sm font-medium text-gray-500">{stat.name}</div>
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

