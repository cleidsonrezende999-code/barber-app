"use client";

import { useState } from "react";
import { Scissors, Mail, Lock, User, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (isLogin) {
      // Simular login
      if (email && password) {
        localStorage.setItem("adminAuth", "true");
        localStorage.setItem("adminEmail", email);
        router.push("/admin");
      } else {
        alert("Preencha todos os campos!");
      }
    } else {
      // Simular cadastro
      if (email && password && name) {
        localStorage.setItem("adminAuth", "true");
        localStorage.setItem("adminEmail", email);
        localStorage.setItem("adminName", name);
        router.push("/admin");
      } else {
        alert("Preencha todos os campos!");
      }
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0B0B] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <Button
          onClick={() => router.push("/")}
          variant="ghost"
          className="mb-6 text-[#D4AF37] hover:text-[#FFD700] hover:bg-[#D4AF37]/10"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Voltar
        </Button>

        <Card className="bg-[#1a1a1a] border-[#D4AF37]/30 shadow-2xl">
          <div className="p-8">
            {/* Logo */}
            <div className="flex items-center justify-center gap-3 mb-8">
              <div className="bg-gradient-to-br from-[#D4AF37] to-[#FFD700] p-3 rounded-xl shadow-2xl">
                <Scissors className="w-8 h-8 text-[#0B0B0B]" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-[#D4AF37]">Barber Master</h1>
                <p className="text-xs text-[#D4AF37]/70">Painel Administrativo</p>
              </div>
            </div>

            {/* Toggle Login/Cadastro */}
            <div className="flex gap-2 mb-6 bg-[#0B0B0B] p-1 rounded-lg">
              <button
                onClick={() => setIsLogin(true)}
                className={`flex-1 py-2 px-4 rounded-md font-semibold transition-all ${
                  isLogin
                    ? "bg-[#D4AF37] text-[#0B0B0B]"
                    : "text-[#D4AF37] hover:bg-[#D4AF37]/10"
                }`}
              >
                Entrar
              </button>
              <button
                onClick={() => setIsLogin(false)}
                className={`flex-1 py-2 px-4 rounded-md font-semibold transition-all ${
                  !isLogin
                    ? "bg-[#D4AF37] text-[#0B0B0B]"
                    : "text-[#D4AF37] hover:bg-[#D4AF37]/10"
                }`}
              >
                Cadastrar
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {!isLogin && (
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-[#D4AF37] font-semibold">
                    Nome Completo
                  </Label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#D4AF37]/50" />
                    <Input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Seu nome"
                      className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] pl-10 focus:border-[#D4AF37] focus:ring-[#D4AF37]"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="email" className="text-[#D4AF37] font-semibold">
                  E-mail
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#D4AF37]/50" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu@email.com"
                    className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] pl-10 focus:border-[#D4AF37] focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-[#D4AF37] font-semibold">
                  Senha
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#D4AF37]/50" />
                  <Input
                    id="password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="bg-[#0B0B0B] border-[#D4AF37]/30 text-[#F5F5F5] pl-10 focus:border-[#D4AF37] focus:ring-[#D4AF37]"
                  />
                </div>
              </div>

              <Button
                type="submit"
                className="w-full bg-gradient-to-r from-[#D4AF37] to-[#FFD700] hover:from-[#FFD700] hover:to-[#D4AF37] text-[#0B0B0B] font-bold py-6 transition-all duration-300 hover:scale-105 shadow-2xl mt-6"
              >
                {isLogin ? "Entrar no Painel" : "Criar Conta"}
              </Button>
            </form>

            {isLogin && (
              <p className="text-center text-[#F5F5F5]/50 text-sm mt-4">
                Esqueceu sua senha?{" "}
                <button className="text-[#D4AF37] hover:text-[#FFD700] font-semibold">
                  Recuperar
                </button>
              </p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
