export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      academias: {
        Row: {
          activa: boolean
          ciudad: string | null
          creada_en: string
          id: string
          nombre: string
        }
        ComputedFields: never
        Insert: {
          activa?: boolean
          ciudad?: string | null
          creada_en?: string
          id?: string
          nombre: string
        }
        Update: {
          activa?: boolean
          ciudad?: string | null
          creada_en?: string
          id?: string
          nombre?: string
        }
        Relationships: []
      }
      alumno_formas: {
        Row: {
          alumno_id: string
          desde: string
          forma: Database["public"]["Enums"]["forma_codigo"]
        }
        ComputedFields: never
        Insert: {
          alumno_id: string
          desde?: string
          forma: Database["public"]["Enums"]["forma_codigo"]
        }
        Update: {
          alumno_id?: string
          desde?: string
          forma?: Database["public"]["Enums"]["forma_codigo"]
        }
        Relationships: [
          {
            foreignKeyName: "alumno_formas_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      alumno_periodo: {
        Row: {
          actualizado_en: string
          actualizado_por: string | null
          alumno_id: string
          federado: boolean
          ludosport_plus: boolean
          periodo_id: string
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          actualizado_por?: string | null
          alumno_id: string
          federado?: boolean
          ludosport_plus?: boolean
          periodo_id: string
        }
        Update: {
          actualizado_en?: string
          actualizado_por?: string | null
          alumno_id?: string
          federado?: boolean
          ludosport_plus?: boolean
          periodo_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "alumno_periodo_actualizado_por_fkey"
            columns: ["actualizado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alumno_periodo_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "alumno_periodo_periodo_id_fkey"
            columns: ["periodo_id"]
            isOneToOne: false
            referencedRelation: "periodos"
            referencedColumns: ["id"]
          },
        ]
      }
      alumno_rangos: {
        Row: {
          actualizado_en: string
          alumno_id: string
          rango: Database["public"]["Enums"]["rango_alumno"]
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          alumno_id: string
          rango: Database["public"]["Enums"]["rango_alumno"]
        }
        Update: {
          actualizado_en?: string
          alumno_id?: string
          rango?: Database["public"]["Enums"]["rango_alumno"]
        }
        Relationships: [
          {
            foreignKeyName: "alumno_rangos_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: true
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      asistencia_invitados: {
        Row: {
          asistio: boolean
          es_menor: boolean
          invitado_id: string
          registrado_en: string
          registrado_por: string | null
          tutor_consentimiento: boolean | null
          tutor_contacto: string | null
        }
        ComputedFields: never
        Insert: {
          asistio: boolean
          es_menor?: boolean
          invitado_id: string
          registrado_en?: string
          registrado_por?: string | null
          tutor_consentimiento?: boolean | null
          tutor_contacto?: string | null
        }
        Update: {
          asistio?: boolean
          es_menor?: boolean
          invitado_id?: string
          registrado_en?: string
          registrado_por?: string | null
          tutor_consentimiento?: boolean | null
          tutor_contacto?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asistencia_invitados_invitado_id_fkey"
            columns: ["invitado_id"]
            isOneToOne: true
            referencedRelation: "invitados"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencia_invitados_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      asistencias: {
        Row: {
          actualizado_en: string
          alumno_id: string
          con_aviso: boolean
          estado: Database["public"]["Enums"]["estado_asistencia"]
          id: string
          registrado_en: string
          registrado_por: string | null
          sesion_id: string
          tipo: Database["public"]["Enums"]["tipo_asistencia"]
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          alumno_id: string
          con_aviso?: boolean
          estado: Database["public"]["Enums"]["estado_asistencia"]
          id?: string
          registrado_en?: string
          registrado_por?: string | null
          sesion_id: string
          tipo?: Database["public"]["Enums"]["tipo_asistencia"]
        }
        Update: {
          actualizado_en?: string
          alumno_id?: string
          con_aviso?: boolean
          estado?: Database["public"]["Enums"]["estado_asistencia"]
          id?: string
          registrado_en?: string
          registrado_por?: string | null
          sesion_id?: string
          tipo?: Database["public"]["Enums"]["tipo_asistencia"]
        }
        Relationships: [
          {
            foreignKeyName: "asistencias_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencias_registrado_por_fkey"
            columns: ["registrado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencias_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones"
            referencedColumns: ["id"]
          },
        ]
      }
      auditoria: {
        Row: {
          antes: Json | null
          creado_en: string
          despues: Json | null
          id: string
          registro: string
          tabla: string
          usuario: string | null
        }
        ComputedFields: never
        Insert: {
          antes?: Json | null
          creado_en?: string
          despues?: Json | null
          id?: string
          registro: string
          tabla: string
          usuario?: string | null
        }
        Update: {
          antes?: Json | null
          creado_en?: string
          despues?: Json | null
          id?: string
          registro?: string
          tabla?: string
          usuario?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "auditoria_usuario_fkey"
            columns: ["usuario"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      avisos: {
        Row: {
          alumno_id: string
          creado_en: string
          id: string
          sesion_id: string
        }
        ComputedFields: never
        Insert: {
          alumno_id: string
          creado_en?: string
          id?: string
          sesion_id: string
        }
        Update: {
          alumno_id?: string
          creado_en?: string
          id?: string
          sesion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "avisos_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "avisos_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones"
            referencedColumns: ["id"]
          },
        ]
      }
      clases: {
        Row: {
          academia_id: string
          activa: boolean
          creada_en: string
          dia: number
          forma: Database["public"]["Enums"]["forma_codigo"] | null
          hora: string
          id: string
          nombre: string
          profesor_id: string | null
        }
        ComputedFields: never
        Insert: {
          academia_id: string
          activa?: boolean
          creada_en?: string
          dia: number
          forma?: Database["public"]["Enums"]["forma_codigo"] | null
          hora: string
          id?: string
          nombre: string
          profesor_id?: string | null
        }
        Update: {
          academia_id?: string
          activa?: boolean
          creada_en?: string
          dia?: number
          forma?: Database["public"]["Enums"]["forma_codigo"] | null
          hora?: string
          id?: string
          nombre?: string
          profesor_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "clases_academia_id_fkey"
            columns: ["academia_id"]
            isOneToOne: false
            referencedRelation: "academias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "clases_profesor_id_fkey"
            columns: ["profesor_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      config: {
        Row: {
          clave: string
          valor: string
        }
        ComputedFields: never
        Insert: {
          clave: string
          valor: string
        }
        Update: {
          clave?: string
          valor?: string
        }
        Relationships: []
      }
      festivos: {
        Row: {
          academia_id: string
          fecha: string
          id: string
          nombre: string | null
        }
        ComputedFields: never
        Insert: {
          academia_id: string
          fecha: string
          id?: string
          nombre?: string | null
        }
        Update: {
          academia_id?: string
          fecha?: string
          id?: string
          nombre?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "festivos_academia_id_fkey"
            columns: ["academia_id"]
            isOneToOne: false
            referencedRelation: "academias"
            referencedColumns: ["id"]
          },
        ]
      }
      inscripciones_recuperacion: {
        Row: {
          alumno_id: string
          creada_en: string
          id: string
          sesion_id: string
        }
        ComputedFields: never
        Insert: {
          alumno_id: string
          creada_en?: string
          id?: string
          sesion_id: string
        }
        Update: {
          alumno_id?: string
          creada_en?: string
          id?: string
          sesion_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "inscripciones_recuperacion_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inscripciones_recuperacion_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones"
            referencedColumns: ["id"]
          },
        ]
      }
      invitados: {
        Row: {
          academia_id: string
          correo: string
          creado_en: string
          creado_por: string | null
          id: string
          nombre: string
          sesion_id: string
          telefono: string
        }
        ComputedFields: never
        Insert: {
          academia_id: string
          correo: string
          creado_en?: string
          creado_por?: string | null
          id?: string
          nombre: string
          sesion_id: string
          telefono: string
        }
        Update: {
          academia_id?: string
          correo?: string
          creado_en?: string
          creado_por?: string | null
          id?: string
          nombre?: string
          sesion_id?: string
          telefono?: string
        }
        Relationships: [
          {
            foreignKeyName: "invitados_academia_id_fkey"
            columns: ["academia_id"]
            isOneToOne: false
            referencedRelation: "academias"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitados_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitados_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones"
            referencedColumns: ["id"]
          },
        ]
      }
      matriculas: {
        Row: {
          alumno_id: string
          clase_id: string
          creada_en: string
          desde: string
          hasta: string | null
          id: string
        }
        ComputedFields: never
        Insert: {
          alumno_id: string
          clase_id: string
          creada_en?: string
          desde: string
          hasta?: string | null
          id?: string
        }
        Update: {
          alumno_id?: string
          clase_id?: string
          creada_en?: string
          desde?: string
          hasta?: string | null
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "matriculas_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "matriculas_clase_id_fkey"
            columns: ["clase_id"]
            isOneToOne: false
            referencedRelation: "clases"
            referencedColumns: ["id"]
          },
        ]
      }
      movimientos_saldo: {
        Row: {
          alumno_id: string
          cantidad: number
          creado_en: string
          creado_por: string | null
          id: string
          motivo: string | null
          periodo_id: string
          sesion_id: string | null
          tipo: Database["public"]["Enums"]["tipo_movimiento"]
        }
        ComputedFields: never
        Insert: {
          alumno_id: string
          cantidad: number
          creado_en?: string
          creado_por?: string | null
          id?: string
          motivo?: string | null
          periodo_id: string
          sesion_id?: string | null
          tipo: Database["public"]["Enums"]["tipo_movimiento"]
        }
        Update: {
          alumno_id?: string
          cantidad?: number
          creado_en?: string
          creado_por?: string | null
          id?: string
          motivo?: string | null
          periodo_id?: string
          sesion_id?: string | null
          tipo?: Database["public"]["Enums"]["tipo_movimiento"]
        }
        Relationships: [
          {
            foreignKeyName: "movimientos_saldo_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_saldo_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_saldo_periodo_id_fkey"
            columns: ["periodo_id"]
            isOneToOne: false
            referencedRelation: "periodos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "movimientos_saldo_sesion_id_fkey"
            columns: ["sesion_id"]
            isOneToOne: false
            referencedRelation: "sesiones"
            referencedColumns: ["id"]
          },
        ]
      }
      perfiles: {
        Row: {
          academia_id: string | null
          actualizado_en: string
          correo: string
          creado_en: string
          estado: Database["public"]["Enums"]["estado_cuenta"]
          id: string
          motivo_rechazo: string | null
          nacimiento: string
          nombre: string
          rol: Database["public"]["Enums"]["rol_usuario"]
          telefono: string
        }
        ComputedFields: never
        Insert: {
          academia_id?: string | null
          actualizado_en?: string
          correo: string
          creado_en?: string
          estado?: Database["public"]["Enums"]["estado_cuenta"]
          id: string
          motivo_rechazo?: string | null
          nacimiento: string
          nombre: string
          rol: Database["public"]["Enums"]["rol_usuario"]
          telefono: string
        }
        Update: {
          academia_id?: string | null
          actualizado_en?: string
          correo?: string
          creado_en?: string
          estado?: Database["public"]["Enums"]["estado_cuenta"]
          id?: string
          motivo_rechazo?: string | null
          nacimiento?: string
          nombre?: string
          rol?: Database["public"]["Enums"]["rol_usuario"]
          telefono?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfiles_academia_id_fkey"
            columns: ["academia_id"]
            isOneToOne: false
            referencedRelation: "academias"
            referencedColumns: ["id"]
          },
        ]
      }
      periodos: {
        Row: {
          creado_en: string
          fin: string
          id: string
          inicio: string
          nombre: string
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          fin: string
          id?: string
          inicio: string
          nombre: string
        }
        Update: {
          creado_en?: string
          fin?: string
          id?: string
          inicio?: string
          nombre?: string
        }
        Relationships: []
      }
      propuestas_ascenso: {
        Row: {
          alumno_id: string
          antes: Json | null
          creada_en: string
          despues: Json | null
          estado: Database["public"]["Enums"]["estado_ascenso"]
          forma: Database["public"]["Enums"]["forma_codigo"] | null
          id: string
          motivo: string | null
          propuesto_por: string
          rango: Database["public"]["Enums"]["rango_alumno"] | null
          resuelta_en: string | null
          resuelta_por: string | null
          tipo: string
        }
        ComputedFields: never
        Insert: {
          alumno_id: string
          antes?: Json | null
          creada_en?: string
          despues?: Json | null
          estado?: Database["public"]["Enums"]["estado_ascenso"]
          forma?: Database["public"]["Enums"]["forma_codigo"] | null
          id?: string
          motivo?: string | null
          propuesto_por: string
          rango?: Database["public"]["Enums"]["rango_alumno"] | null
          resuelta_en?: string | null
          resuelta_por?: string | null
          tipo: string
        }
        Update: {
          alumno_id?: string
          antes?: Json | null
          creada_en?: string
          despues?: Json | null
          estado?: Database["public"]["Enums"]["estado_ascenso"]
          forma?: Database["public"]["Enums"]["forma_codigo"] | null
          id?: string
          motivo?: string | null
          propuesto_por?: string
          rango?: Database["public"]["Enums"]["rango_alumno"] | null
          resuelta_en?: string | null
          resuelta_por?: string | null
          tipo?: string
        }
        Relationships: [
          {
            foreignKeyName: "propuestas_ascenso_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_ascenso_propuesto_por_fkey"
            columns: ["propuesto_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "propuestas_ascenso_resuelta_por_fkey"
            columns: ["resuelta_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      sesiones: {
        Row: {
          clase_id: string
          creada_en: string
          es_extra: boolean
          estado: Database["public"]["Enums"]["estado_sesion"]
          fecha: string
          hora: string
          id: string
          inicio: string
          motivo_cancelacion: string | null
          sustituto_id: string | null
        }
        ComputedFields: never
        Insert: {
          clase_id: string
          creada_en?: string
          es_extra?: boolean
          estado?: Database["public"]["Enums"]["estado_sesion"]
          fecha: string
          hora: string
          id?: string
          inicio: string
          motivo_cancelacion?: string | null
          sustituto_id?: string | null
        }
        Update: {
          clase_id?: string
          creada_en?: string
          es_extra?: boolean
          estado?: Database["public"]["Enums"]["estado_sesion"]
          fecha?: string
          hora?: string
          id?: string
          inicio?: string
          motivo_cancelacion?: string | null
          sustituto_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sesiones_clase_id_fkey"
            columns: ["clase_id"]
            isOneToOne: false
            referencedRelation: "clases"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sesiones_sustituto_id_fkey"
            columns: ["sustituto_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitudes_cambio: {
        Row: {
          antes: Json | null
          creada_en: string
          estado: Database["public"]["Enums"]["estado_solicitud"]
          id: string
          motivo: string | null
          nacimiento: string
          nombre: string
          perfil_id: string
          resuelta_en: string | null
          resuelta_por: string | null
          telefono: string
        }
        ComputedFields: never
        Insert: {
          antes?: Json | null
          creada_en?: string
          estado?: Database["public"]["Enums"]["estado_solicitud"]
          id?: string
          motivo?: string | null
          nacimiento: string
          nombre: string
          perfil_id: string
          resuelta_en?: string | null
          resuelta_por?: string | null
          telefono: string
        }
        Update: {
          antes?: Json | null
          creada_en?: string
          estado?: Database["public"]["Enums"]["estado_solicitud"]
          id?: string
          motivo?: string | null
          nacimiento?: string
          nombre?: string
          perfil_id?: string
          resuelta_en?: string | null
          resuelta_por?: string | null
          telefono?: string
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_cambio_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_cambio_resuelta_por_fkey"
            columns: ["resuelta_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
      tutores: {
        Row: {
          alumno_id: string
          consentimiento: boolean
          contacto: string
          creado_en: string
          id: string
          nombre: string
          verificado_en: string | null
          verificado_por: string | null
        }
        ComputedFields: never
        Insert: {
          alumno_id: string
          consentimiento: boolean
          contacto: string
          creado_en?: string
          id?: string
          nombre: string
          verificado_en?: string | null
          verificado_por?: string | null
        }
        Update: {
          alumno_id?: string
          consentimiento?: boolean
          contacto?: string
          creado_en?: string
          id?: string
          nombre?: string
          verificado_en?: string | null
          verificado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "tutores_alumno_id_fkey"
            columns: ["alumno_id"]
            isOneToOne: true
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tutores_verificado_por_fkey"
            columns: ["verificado_por"]
            isOneToOne: false
            referencedRelation: "perfiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      academia_actual: { Args: Record<PropertyKey, never>; Returns: string }
      academia_de_alumno: { Args: { p_alumno: string }; Returns: string }
      academia_de_clase: { Args: { p_clase: string }; Returns: string }
      academia_de_sesion: { Args: { p_sesion: string }; Returns: string }
      academia_de_usuario: { Args: { p_usuario: string }; Returns: string }
      activar_academia: {
        Args: { p_activa: boolean; p_id: string }
        Returns: undefined
      }
      ajustar_nivel: {
        Args: {
          p_alumno: string
          p_formas: Database["public"]["Enums"]["forma_codigo"][]
          p_rango: Database["public"]["Enums"]["rango_alumno"]
        }
        Returns: undefined
      }
      ajustar_saldo: {
        Args: {
          p_alumno: string
          p_cantidad: number
          p_motivo: string
          p_periodo: string
        }
        Returns: undefined
      }
      alumnos_de_sesion: {
        Args: { p_sesion: string }
        Returns: {
          alumno_id: string
          nombre: string
        }[]
      }
      anadir_festivo: {
        Args: { p_academia: string; p_fecha: string; p_nombre?: string }
        Returns: string
      }
      aprobar_ascenso: { Args: { p_id: string }; Returns: undefined }
      aprobar_cambio: { Args: { p_id: string }; Returns: undefined }
      aprobar_cuenta: { Args: { p_id: string }; Returns: undefined }
      apuntadas_pendientes: {
        Args: { p_alumno: string; p_periodo: string }
        Returns: number
      }
      apuntarse_recuperacion: { Args: { p_sesion: string }; Returns: undefined }
      arma_de: {
        Args: { p: Database["public"]["Enums"]["forma_codigo"] }
        Returns: string
      }
      ascensos_visibles: {
        Args: Record<PropertyKey, never>
        Returns: {
          alumno_id: string
          alumno_nombre: string
          creada_en: string
          estado: Database["public"]["Enums"]["estado_ascenso"]
          forma: Database["public"]["Enums"]["forma_codigo"]
          id: string
          motivo: string
          propuesto_nombre: string
          propuesto_por: string
          rango: Database["public"]["Enums"]["rango_alumno"]
          resuelta_en: string
          tipo: string
        }[]
      }
      asignar_sustituto: {
        Args: { p_sesion: string; p_sustituto: string }
        Returns: undefined
      }
      avisar_ausencia: { Args: { p_sesion: string }; Returns: undefined }
      baja_alumno: { Args: { p_alumno: string }; Returns: undefined }
      cambiar_academia_alumno: {
        Args: { p_academia: string; p_alumno: string }
        Returns: undefined
      }
      cambiar_aviso: {
        Args: { p_avisar: boolean; p_sesion: string }
        Returns: undefined
      }
      cambiar_estado_cuenta: {
        Args: {
          p_desde: Database["public"]["Enums"]["estado_cuenta"][]
          p_hacia: Database["public"]["Enums"]["estado_cuenta"]
          p_id: string
          p_motivo?: string
        }
        Returns: undefined
      }
      cancelar_ascenso: { Args: { p_id: string }; Returns: undefined }
      cancelar_aviso: { Args: { p_sesion: string }; Returns: undefined }
      cancelar_cambio: { Args: Record<PropertyKey, never>; Returns: undefined }
      cancelar_sesion: {
        Args: { p_cancelar?: boolean; p_sesion: string }
        Returns: undefined
      }
      conceder_recuperable: {
        Args: { p_alumno: string; p_motivo: string; p_sesion: string }
        Returns: undefined
      }
      conjunto_formas_valido: {
        Args: { p_formas: Database["public"]["Enums"]["forma_codigo"][] }
        Returns: boolean
      }
      crear_academia: {
        Args: { p_ciudad: string; p_nombre: string }
        Returns: string
      }
      crear_periodo: {
        Args: { p_fin: string; p_inicio: string; p_nombre: string }
        Returns: string
      }
      crear_sesion_extra: {
        Args: { p_clase: string; p_fecha: string; p_hora: string }
        Returns: string
      }
      dashboard_asistencias: {
        Args: { p_academia?: string; p_periodo: string }
        Returns: {
          alumno_id: string
          clase_id: string
          con_aviso: boolean
          estado: string
          fecha: string
          tipo: string
        }[]
      }
      desactivar_cuenta: { Args: { p_id: string }; Returns: undefined }
      desapuntarse_recuperacion: {
        Args: { p_sesion: string }
        Returns: undefined
      }
      deshacer_concesion: {
        Args: { p_alumno: string; p_sesion: string }
        Returns: undefined
      }
      desmatricular: {
        Args: { p_alumno: string; p_clase: string; p_hasta?: string }
        Returns: undefined
      }
      editar_academia: {
        Args: { p_ciudad: string; p_id: string; p_nombre: string }
        Returns: undefined
      }
      editar_periodo: {
        Args: {
          p_fin: string
          p_id: string
          p_inicio: string
          p_nombre: string
        }
        Returns: undefined
      }
      es_carpeta_de_usuario: { Args: { p_carpeta: string }; Returns: string }
      establecer_alumno_periodo: {
        Args: {
          p_alumno: string
          p_federado: boolean
          p_ludosport_plus: boolean
          p_periodo: string
        }
        Returns: undefined
      }
      exigir_gestion: { Args: { p_academia: string }; Returns: undefined }
      exigir_permiso_lista: {
        Args: { p_escribir: boolean; p_sesion: string }
        Returns: boolean
      }
      fijar_nivel: {
        Args: {
          p_alumno: string
          p_formas: Database["public"]["Enums"]["forma_codigo"][]
          p_rango: Database["public"]["Enums"]["rango_alumno"]
        }
        Returns: undefined
      }
      forma_previa: {
        Args: { p: Database["public"]["Enums"]["forma_codigo"] }
        Returns: Database["public"]["Enums"]["forma_codigo"]
      }
      formas_de: {
        Args: { p_alumno: string }
        Returns: Database["public"]["Enums"]["forma_codigo"][]
      }
      generar_sesiones_clase: {
        Args: { p_clase: string; p_desde: string }
        Returns: number
      }
      guardar_clase: {
        Args: {
          p_academia: string
          p_dia: number
          p_forma: Database["public"]["Enums"]["forma_codigo"]
          p_hora: string
          p_id: string
          p_nombre: string
          p_profesor: string
        }
        Returns: string
      }
      guardar_lista: {
        Args: { p_alumnos: Json; p_invitados?: Json; p_sesion: string }
        Returns: undefined
      }
      invitados_sin_apuntar: {
        Args: { p_academia?: string }
        Returns: {
          academia_id: string
          asistio: boolean
          correo: string
          dia: string
          id: string
          nombre: string
          telefono: string
        }[]
      }
      listado_alumnos: {
        Args: { p_academia: string; p_periodo: string }
        Returns: {
          alumno_id: string
          correo: string
          federado: boolean
          ludosport_plus: boolean
          nacimiento: string
          nombre: string
          telefono: string
          tutor_contacto: string
          tutor_nombre: string
        }[]
      }
      matriculados_de_sesion: {
        Args: { p_sesion: string }
        Returns: {
          alumno_id: string
          nombre: string
        }[]
      }
      matricular: {
        Args: { p_alumno: string; p_clase: string; p_desde?: string }
        Returns: string
      }
      niveles_visibles: {
        Args: Record<PropertyKey, never>
        Returns: {
          academia_id: string
          alumno_id: string
          formas: Database["public"]["Enums"]["forma_codigo"][]
          nombre: string
          rango: Database["public"]["Enums"]["rango_alumno"]
        }[]
      }
      normalizar_telefono: { Args: { p_telefono: string }; Returns: string }
      obtener_lista: {
        Args: { p_sesion: string }
        Returns: {
          asistio: boolean
          clase: string
          con_aviso: boolean
          es_menor: boolean
          estado: string
          guardado: boolean
          id: string
          nombre: string
          tipo: string
          tutor_consentimiento: boolean
          tutor_contacto: string
        }[]
      }
      periodo_de_fecha: { Args: { p_fecha: string }; Returns: string }
      plazo_correccion_horas: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      proponer_ascenso: {
        Args: {
          p_alumno: string
          p_forma?: Database["public"]["Enums"]["forma_codigo"]
          p_rango?: Database["public"]["Enums"]["rango_alumno"]
          p_tipo: string
        }
        Returns: string
      }
      puede_gestionar: { Args: { p_objetivo: string }; Returns: boolean }
      puede_resolver_ascenso: { Args: { p_alumno: string }; Returns: boolean }
      puede_resolver_cambio: { Args: { p_objetivo: string }; Returns: boolean }
      quitar_festivo: { Args: { p_festivo: string }; Returns: undefined }
      rango_de: {
        Args: { p_alumno: string }
        Returns: Database["public"]["Enums"]["rango_alumno"]
      }
      reactivar_cuenta: { Args: { p_id: string }; Returns: undefined }
      rechazar_ascenso: {
        Args: { p_id: string; p_motivo?: string }
        Returns: undefined
      }
      rechazar_cambio: {
        Args: { p_id: string; p_motivo?: string }
        Returns: undefined
      }
      rechazar_cuenta: {
        Args: { p_id: string; p_motivo?: string }
        Returns: undefined
      }
      registrar_invitado: {
        Args: {
          p_correo: string
          p_nombre: string
          p_sesion: string
          p_telefono: string
        }
        Returns: string
      }
      reporte_clase: {
        Args: { p_clase: string; p_desde: string; p_hasta: string }
        Returns: {
          con_aviso: boolean
          estado: string
          fecha: string
          nombre: string
          tipo: string
        }[]
      }
      rol_actual: {
        Args: Record<PropertyKey, never>
        Returns: Database["public"]["Enums"]["rol_usuario"]
      }
      saldo_alumno: {
        Args: { p_alumno: string; p_periodo?: string }
        Returns: number
      }
      saldo_de: {
        Args: { p_alumno: string; p_periodo: string }
        Returns: number
      }
      seguimiento_alumno: {
        Args: { p_alumno: string; p_periodo: string }
        Returns: {
          clase: string
          clase_id: string
          con_aviso: boolean
          concedido: number
          concedido_por: string
          estado: string
          fecha: string
          hora: string
          sesion_id: string
          tipo: string
        }[]
      }
      sesiones_recuperables: {
        Args: Record<PropertyKey, never>
        Returns: {
          academia: string
          apuntada: boolean
          ciudad: string
          clase: string
          fecha: string
          hora: string
          sesion_id: string
        }[]
      }
      solicitar_cambio: {
        Args: { p_nacimiento: string; p_nombre: string; p_telefono: string }
        Returns: string
      }
      transicion_forma: {
        Args: {
          p_destino: Database["public"]["Enums"]["forma_codigo"]
          p_formas: Database["public"]["Enums"]["forma_codigo"][]
        }
        Returns: Database["public"]["Enums"]["forma_codigo"][]
      }
      volver_a_solicitar: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
    }
    Enums: {
      estado_ascenso: "pendiente" | "aprobada" | "rechazada" | "cancelada"
      estado_asistencia: "presente" | "ausente"
      estado_cuenta: "pendiente" | "activo" | "rechazado" | "desactivado"
      estado_sesion: "activa" | "cancelada"
      estado_solicitud: "pendiente" | "aprobada" | "rechazada" | "cancelada"
      forma_codigo:
        | "F1"
        | "F2"
        | "Ypsilon"
        | "F3L"
        | "F4L"
        | "F5L"
        | "F3S"
        | "F4S"
        | "F5S"
        | "F3D"
        | "F4D"
        | "F5D"
      rango_alumno: "novizzio" | "iniziato" | "academico" | "cavaliere"
      rol_usuario: "rector" | "dean" | "profesor" | "alumno"
      tipo_asistencia: "regular" | "recuperacion"
      tipo_movimiento:
        | "generado"
        | "usado"
        | "devuelto"
        | "concedido"
        | "perdido"
        | "ajuste"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      estado_ascenso: ["pendiente", "aprobada", "rechazada", "cancelada"],
      estado_asistencia: ["presente", "ausente"],
      estado_cuenta: ["pendiente", "activo", "rechazado", "desactivado"],
      estado_sesion: ["activa", "cancelada"],
      estado_solicitud: ["pendiente", "aprobada", "rechazada", "cancelada"],
      forma_codigo: [
        "F1",
        "F2",
        "Ypsilon",
        "F3L",
        "F4L",
        "F5L",
        "F3S",
        "F4S",
        "F5S",
        "F3D",
        "F4D",
        "F5D",
      ],
      rango_alumno: ["novizzio", "iniziato", "academico", "cavaliere"],
      rol_usuario: ["rector", "dean", "profesor", "alumno"],
      tipo_asistencia: ["regular", "recuperacion"],
      tipo_movimiento: [
        "generado",
        "usado",
        "devuelto",
        "concedido",
        "perdido",
        "ajuste",
      ],
    },
  },
} as const
