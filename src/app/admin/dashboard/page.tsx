"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { 
  Scissors, 
  DollarSign, 
  User, 
  LogOut, 
  TrendingUp, 
  Calendar,
  CheckCircle,
  Clock,
  ArrowLeft,
  BarChart3
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase, isSupabaseConfigured } from "@/lib/supabase";

interface Barber {
  id: string;
  name: string;
  specialty: string;
  services: Service[];
  barbershopId: string;
  workingHours?: {
    start: string;
    end: string;
  };
}

interface Service {
  id: string;
  name: string;
  price: number;
}

interface Appointment {
  id: string;
  barberId: string;
  serviceId: string;
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  status: string;
  price?: number;
  completedAt?: string; // Data de conclusão (SEMPRE HOJE quando concluir)
}

interface BarberStats {
  totalCuts: number;
  totalEarnings: number;
  pendingAppointments: number;
}

type TimePeriod = "today" | "week" | "month" | "3months" | "year";

const serviceTypes = [
  { id: "corte", name: "Corte" },
  { id: "corte-barba", name: "Corte + Barba" },
  { id: "corte-pigmentacao", name: "Corte + Pigmentação" },
  { id: "pezinho", name: "Pezinho" },
];

export default function BarberDashboard() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [selectedBarber, setSelectedBarber] = useState<string>("");
  const [timePeriod, setTimePeriod] = useState<TimePeriod>("today");
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [stats, setStats] = useState<BarberStats>({
    totalCuts: 0,
    totalEarnings: 0,
    pendingAppointments: 0,
  });

  useEffect(() => {
    const auth = localStorage.getItem("adminAuth");
    const email = localStorage.getItem("adminEmail");
    
    if (auth === "true" && email) {
      setIsAuthenticated(true);
      setAdminEmail(email);
      loadBarbers();
      loadAppointments();
    } else {
      router.push("/auth");
    }
  }, [router]);

  useEffect(() => {
    if (selectedBarber) {
      calculateStats();
    }
  }, [selectedBarber, appointments, timePeriod]);

  const loadBarbers = () => {
    const savedBarbers = localStorage.getItem("barbers");
    if (savedBarbers) {
      const parsedBarbers = JSON.parse(savedBarbers);
      setBarbers(parsedBarbers);
      
      // Se o barbeiro selecionado foi excluído, limpa a seleção
      if (selectedBarber && !parsedBarbers.find((b: Barber) => b.id === selectedBarber)) {
        setSelectedBarber("");
      }
    }
  };

  const loadAppointments = async () => {
    // SEMPRE carrega do localStorage (fonte principal de verdade)
    const savedAppointments = localStorage.getItem("appointments");
    if (savedAppointments) {
      setAppointments(JSON.parse(savedAppointments));
    }

    // Se Supabase configurado, sincroniza também
    if (isSupabaseConfigured() && supabase) {
      try {
        const { data, error } = await supabase
          .from('appointments')
          .select('*')
          .order('date', { ascending: true });

        if (error) throw error;

        if (data) {
          // Mescla dados do Supabase com localStorage (localStorage tem prioridade)
          const localData = savedAppointments ? JSON.parse(savedAppointments) : [];
          const localIds = new Set(localData.map((apt: Appointment) => apt.id));
          
          const supabaseData: Appointment[] = data
            .filter(apt => !localIds.has(apt.id))
            .map(apt => ({
              id: apt.id,
              barberId: apt.barber_id,
              serviceId: apt.service,
              date: apt.date,
              time: apt.time,
              clientName: apt.client_name,
              clientPhone: apt.client_phone,
              status: apt.status || 'pending',
              completedAt: undefined, // Não usa completed_at do Supabase
            }));
          
          const mergedData = [...localData, ...supabaseData];
          setAppointments(mergedData);
          localStorage.setItem("appointments", JSON.stringify(mergedData));
        }
      } catch (error) {
        // Fallback silencioso - localStorage já foi carregado
      }
    }
  };

  // Recarrega barbeiros quando a lista de barbeiros muda no localStorage
  useEffect(() => {
    const handleStorageChange = () => {
      loadBarbers();
    };

    window.addEventListener('storage', handleStorageChange);
    
    // Também monitora mudanças internas (quando outro componente atualiza)
    const interval = setInterval(() => {
      const savedBarbers = localStorage.getItem("barbers");
      if (savedBarbers) {
        const parsedBarbers = JSON.parse(savedBarbers);
        if (JSON.stringify(parsedBarbers) !== JSON.stringify(barbers)) {
          setBarbers(parsedBarbers);
          
          // Se o barbeiro selecionado foi excluído, limpa a seleção
          if (selectedBarber && !parsedBarbers.find((b: Barber) => b.id === selectedBarber)) {
            setSelectedBarber("");
          }
        }
      }
    }, 1000);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [barbers, selectedBarber]);

  const getDateRange = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    let startDate = new Date(today);
    
    switch (timePeriod) {
      case "today":
        // Hoje
        break;
      case "week":
        // Últimos 7 dias
        startDate.setDate(today.getDate() - 7);
        break;
      case "month":
        // Último mês (30 dias)
        startDate.setDate(today.getDate() - 30);
        break;
      case "3months":
        // Últimos 3 meses (90 dias)
        startDate.setDate(today.getDate() - 90);
        break;
      case "year":
        // Último ano (365 dias)
        startDate.setDate(today.getDate() - 365);
        break;
    }
    
    // ✅ CORREÇÃO: endDate deve ser o FIM do dia atual (23:59:59)
    const endDate = new Date(today);
    endDate.setHours(23, 59, 59, 999);
    
    return { startDate, endDate };
  };

  const calculateStats = () => {
    const barber = barbers.find(b => b.id === selectedBarber);
    if (!barber) return;

    const barberAppointments = appointments.filter(apt => apt.barberId === selectedBarber);
    
    const { startDate, endDate } = getDateRange();

    let totalCuts = 0;
    let totalEarnings = 0;
    let pendingAppointments = 0;

    barberAppointments.forEach(apt => {
      // Busca o preço do serviço
      const service = barber.services?.find(s => s.id === apt.serviceId);
      const price = service?.price || 0;

      // Conta pendentes (independente do período)
      if (apt.status === 'pending') {
        pendingAppointments++;
      }

      // Conta concluídos dentro do período selecionado
      // USA A DATA DE CONCLUSÃO (completedAt) em vez da data do agendamento
      if (apt.status === 'completed' && apt.completedAt) {
        const completedDate = new Date(apt.completedAt);
        completedDate.setHours(0, 0, 0, 0);
        
        if (completedDate >= startDate && completedDate <= endDate) {
          totalCuts++;
          totalEarnings += price;
        }
      }
    });

    setStats({
      totalCuts,
      totalEarnings,
      pendingAppointments,
    });
  };

  const handleCompleteAppointment = async (appointmentId: string) => {
    // ✅ REGRA: Data de conclusão = SEMPRE HOJE (independente da data do agendamento)
    const completedAt = new Date().toISOString().split('T')[0]; // Formato: YYYY-MM-DD

    // Atualiza no localStorage (fonte principal)
    const updatedAppointments = appointments.map(apt =>
      apt.id === appointmentId
        ? { ...apt, status: 'completed', completedAt }
        : apt
    );
    
    setAppointments(updatedAppointments);
    localStorage.setItem("appointments", JSON.stringify(updatedAppointments));

    // Se Supabase configurado, atualiza também (mas localStorage é a fonte de verdade)
    if (isSupabaseConfigured() && supabase) {
      try {
        await supabase
          .from('appointments')
          .update({ status: 'completed' })
          .eq('id', appointmentId);
      } catch (error) {
        // Erro silencioso - localStorage já foi atualizado
      }
    }

    alert("✅ Serviço concluído e contabilizado para HOJE!");
  };

  const handleLogout = () => {
    localStorage.removeItem("adminAuth");
    localStorage.removeItem("adminEmail");
    router.push("/");
  };

  const getServiceName = (serviceId: string) => {
    return serviceTypes.find(s => s.id === serviceId)?.name || serviceId;
  };

  const formatDate = (dateString: string) => {
    const [year, month, day] = dateString.split('-');
    return `${day}/${month}/${year}`;
  };

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value);
  };

  const getPendingAppointments = () => {
    if (!selectedBarber) return [];
    return appointments
      .filter(apt => apt.barberId === selectedBarber && apt.status === 'pending')
      .sort((a, b) => {
        const dateA = new Date(`${a.date}T${a.time}`);
        const dateB = new Date(`${b.date}T${b.time}`);
        return dateA.getTime() - dateB.getTime();
      });
  };

  const getCompletedInPeriod = () => {
    if (!selectedBarber) return [];
    
    const { startDate, endDate } = getDateRange();
    
    return appointments
      .filter(apt => {
        if (apt.barberId !== selectedBarber || apt.status !== 'completed') return false;
        
        // USA A DATA DE CONCLUSÃO para filtrar
        if (!apt.completedAt) return false;
        
        const completedDate = new Date(apt.completedAt);
        completedDate.setHours(0, 0, 0, 0);
        
        return completedDate >= startDate && completedDate <= endDate;
      })
      .sort((a, b) => {
        // Ordena pela data de conclusão (mais recente primeiro)
        const dateA = new Date(a.completedAt || a.date);
        const dateB = new Date(b.completedAt || b.date);
        return dateB.getTime() - dateA.getTime();
      });
  };

  const getPeriodLabel = () => {
    switch (timePeriod) {
      case "today":
        return "Hoje";
      case "week":
        return "Última Semana";
      case "month":
        return "Último Mês";
      case "3months":
        return "Últimos 3 Meses";
      case "year":
        return "Último Ano";
      default:
        return "";
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  const selectedBarberData = barbers.find(b => b.id === selectedBarber);

  return (
    <div className="min-h-screen bg-[#0B0B0B] text-[#F5F5F5]">
      <header className="bg-gradient-to-r from-[#1a1a1a] to-[#0B0B0B] border-b border-[#D4AF37]/20 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-3 rounded-xl shadow-2xl">
              <BarChart3 className="w-8 h-8 text-[#0B0B0B]" />
            </div>
            <div>
              <h1 className="text-3xl sm:text-4xl font-bold text-[#D4AF37] tracking-tight">
                Dashboard Barbeiro
              </h1>
              <p className="text-sm text-[#D4AF37]/70">{adminEmail}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Button
              onClick={() => router.push("/admin")}
              variant="outline"
              className="border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37]/10"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
            <Button
              onClick={handleLogout}
              variant="outline"
              className="border-[#D4AF37]/30 text-[#D4AF37] hover:bg-[#D4AF37]/10"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sair
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="space-y-8">
          {/* Seleção de Barbeiro e Período */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-[#1a1a1a] border-[#D4AF37]/30 shadow-2xl">
              <div className="p-6">
                <h3 className="text-xl font-bold text-[#D4AF37] mb-4">Selecione o Barbeiro</h3>
                <Select value={selectedBarber} onValueChange={setSelectedBarber}>
                  <SelectTrigger className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5]">
                    <SelectValue placeholder="Escolha um barbeiro" />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-[#D4AF37]/30">
                    {barbers.map((barber) => (
                      <SelectItem 
                        key={barber.id} 
                        value={barber.id}
                        className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#F5F5F5]"
                      >
                        {barber.name} - {barber.specialty}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </Card>

            <Card className="bg-[#1a1a1a] border-[#D4AF37]/30 shadow-2xl">
              <div className="p-6">
                <h3 className="text-xl font-bold text-[#D4AF37] mb-4">Período</h3>
                <Select value={timePeriod} onValueChange={(value) => setTimePeriod(value as TimePeriod)}>
                  <SelectTrigger className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#1a1a1a] border-[#D4AF37]/30">
                    <SelectItem 
                      value="today"
                      className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#F5F5F5]"
                    >
                      Hoje
                    </SelectItem>
                    <SelectItem 
                      value="week"
                      className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#F5F5F5]"
                    >
                      Última Semana
                    </SelectItem>
                    <SelectItem 
                      value="month"
                      className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#F5F5F5]"
                    >
                      Último Mês
                    </SelectItem>
                    <SelectItem 
                      value="3months"
                      className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#F5F5F5]"
                    >
                      Últimos 3 Meses
                    </SelectItem>
                    <SelectItem 
                      value="year"
                      className="text-[#F5F5F5] focus:bg-[#D4AF37]/20 focus:text-[#F5F5F5]"
                    >
                      Último Ano
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </Card>
          </div>

          {selectedBarber && selectedBarberData && (
            <>
              {/* Cards de Estatísticas */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Total no Período */}
                <Card className="bg-gradient-to-br from-[#D4AF37]/20 to-[#1a1a1a] border-[#D4AF37]/30">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <Scissors className="w-8 h-8 text-[#D4AF37]" />
                      <TrendingUp className="w-5 h-5 text-[#FFD700]" />
                    </div>
                    <h4 className="text-sm text-[#F5F5F5]/60 mb-1">{getPeriodLabel()}</h4>
                    <p className="text-3xl font-bold text-[#D4AF37]">{stats.totalCuts}</p>
                    <p className="text-lg text-[#FFD700] mt-2">{formatCurrency(stats.totalEarnings)}</p>
                  </div>
                </Card>

                {/* Pendentes */}
                <Card className="bg-gradient-to-br from-[#FFD700]/20 to-[#1a1a1a] border-[#FFD700]/30">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <Clock className="w-8 h-8 text-[#FFD700]" />
                      <Calendar className="w-5 h-5 text-[#D4AF37]" />
                    </div>
                    <h4 className="text-sm text-[#F5F5F5]/60 mb-1">Agendamentos Pendentes</h4>
                    <p className="text-3xl font-bold text-[#FFD700]">{stats.pendingAppointments}</p>
                  </div>
                </Card>

                {/* Média por Corte */}
                <Card className="bg-gradient-to-br from-[#4ADE80]/20 to-[#1a1a1a] border-[#4ADE80]/30">
                  <div className="p-6">
                    <div className="flex items-center justify-between mb-4">
                      <DollarSign className="w-8 h-8 text-[#4ADE80]" />
                      <BarChart3 className="w-5 h-5 text-[#4ADE80]" />
                    </div>
                    <h4 className="text-sm text-[#F5F5F5]/60 mb-1">Média por Corte</h4>
                    <p className="text-3xl font-bold text-[#4ADE80]">
                      {stats.totalCuts > 0 ? formatCurrency(stats.totalEarnings / stats.totalCuts) : formatCurrency(0)}
                    </p>
                  </div>
                </Card>
              </div>

              {/* Agendamentos Pendentes */}
              <Card className="bg-[#1a1a1a] border-[#D4AF37]/30">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className="text-xl font-bold text-[#D4AF37] flex items-center gap-2">
                      <Clock className="w-6 h-6" />
                      Agendamentos Pendentes ({stats.pendingAppointments})
                    </h3>
                  </div>

                  {getPendingAppointments().length > 0 ? (
                    <div className="space-y-4">
                      {getPendingAppointments().map((apt) => {
                        const service = selectedBarberData.services?.find(s => s.id === apt.serviceId);
                        const price = service?.price || 0;

                        return (
                          <Card key={apt.id} className="bg-[#0B0B0B] border-[#D4AF37]/20">
                            <div className="p-4">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-3 mb-2">
                                    <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-2 rounded-full">
                                      <User className="w-4 h-4 text-[#0B0B0B]" />
                                    </div>
                                    <div>
                                      <h4 className="font-bold text-[#F5F5F5]">{apt.clientName}</h4>
                                      <p className="text-sm text-[#F5F5F5]/60">{apt.clientPhone}</p>
                                    </div>
                                  </div>
                                  
                                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mt-3">
                                    <div className="flex items-center gap-2 text-sm">
                                      <Scissors className="w-4 h-4 text-[#D4AF37]" />
                                      <span className="text-[#F5F5F5]">{getServiceName(apt.serviceId)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                      <Calendar className="w-4 h-4 text-[#FFD700]" />
                                      <span className="text-[#F5F5F5]">Agendado: {formatDate(apt.date)}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-sm">
                                      <Clock className="w-4 h-4 text-[#4ADE80]" />
                                      <span className="text-[#F5F5F5]">{apt.time}</span>
                                    </div>
                                  </div>

                                  <div className="mt-3 flex items-center gap-2">
                                    <DollarSign className="w-5 h-5 text-[#FFD700]" />
                                    <span className="text-lg font-bold text-[#FFD700]">
                                      {formatCurrency(price)}
                                    </span>
                                  </div>
                                </div>

                                <Button
                                  onClick={() => handleCompleteAppointment(apt.id)}
                                  className="bg-[#4ADE80] hover:bg-[#22C55E] text-[#0B0B0B] font-semibold ml-4"
                                >
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Concluir
                                </Button>
                              </div>
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <Clock className="w-16 h-16 text-[#D4AF37]/30 mx-auto mb-4" />
                      <p className="text-[#F5F5F5]/60">Nenhum agendamento pendente</p>
                    </div>
                  )}
                </div>
              </Card>

              {/* Serviços Concluídos no Período */}
              <Card className="bg-[#1a1a1a] border-[#D4AF37]/30">
                <div className="p-6">
                  <h3 className="text-xl font-bold text-[#D4AF37] mb-6 flex items-center gap-2">
                    <CheckCircle className="w-6 h-6" />
                    Serviços Concluídos - {getPeriodLabel()}
                  </h3>

                  {getCompletedInPeriod().length > 0 ? (
                    <div className="space-y-3">
                      {getCompletedInPeriod().map((apt) => {
                        const service = selectedBarberData.services?.find(s => s.id === apt.serviceId);
                        const price = service?.price || 0;

                        return (
                          <Card key={apt.id} className="bg-[#0B0B0B] border-[#4ADE80]/20">
                            <div className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <div className="bg-[#4ADE80]/20 p-2 rounded-full">
                                    <CheckCircle className="w-4 h-4 text-[#4ADE80]" />
                                  </div>
                                  <div>
                                    <h4 className="font-semibold text-[#F5F5F5]">{apt.clientName}</h4>
                                    <div className="flex items-center gap-3 text-sm text-[#F5F5F5]/60 mt-1">
                                      <span>{getServiceName(apt.serviceId)}</span>
                                      <span>•</span>
                                      <span>Concluído: {formatDate(apt.completedAt || apt.date)}</span>
                                      <span>•</span>
                                      <span>{apt.time}</span>
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right">
                                  <p className="text-lg font-bold text-[#4ADE80]">
                                    {formatCurrency(price)}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </Card>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-12">
                      <CheckCircle className="w-16 h-16 text-[#D4AF37]/30 mx-auto mb-4" />
                      <p className="text-[#F5F5F5]/60">Nenhum serviço concluído no período selecionado</p>
                    </div>
                  )}
                </div>
              </Card>
            </>
          )}

          {!selectedBarber && (
            <Card className="bg-[#1a1a1a] border-[#D4AF37]/30">
              <div className="p-12 text-center">
                <User className="w-16 h-16 text-[#D4AF37]/30 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-[#D4AF37] mb-2">
                  Selecione um barbeiro
                </h3>
                <p className="text-[#F5F5F5]/60">
                  Escolha um barbeiro acima para ver o dashboard completo
                </p>
              </div>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
