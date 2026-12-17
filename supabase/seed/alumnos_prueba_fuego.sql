-- Datos de prueba: 30 alumnos (15 de formas básicas y 15 de avanzadas) y las clases F1, F2, F3L, F4L y F5L
-- en "La orden del fuego". Los alumnos son cuentas inertes (sin contraseña) con correo @seed.example.com.
-- Ejecutar una vez: npx supabase db query --remote --yes -f supabase/seed/alumnos_prueba_fuego.sql
-- Para borrarlos, filtra por correo like '%@seed.example.com' (y las clases por nombre).
do $$
declare
  v_academia constant uuid := '369a0c2e-3c57-4d25-8f6e-40416126cee5';
  v_profesor uuid;
  v_hoy date := (now() at time zone 'Europe/Madrid')::date;
  -- nombre, formas (separadas por coma), rango
  v_alumnos text[][] := array[
    -- 15 de formas básicas
    ['Lucía Fernández Ortega','F1','novizzio'], ['Hugo Martín Salas','F1','novizzio'],
    ['Carmen Ruiz Navarro','F1','novizzio'], ['Daniel Gil Herrera','F1','novizzio'],
    ['Paula Romero Vidal','F1','iniziato'], ['Javier Moreno Castro','F1','novizzio'],
    ['Marta Jiménez Prieto','F1','novizzio'], ['Adrián Serrano Molina','F1','iniziato'],
    ['Elena Torres Campos','F2','novizzio'], ['Pablo Díaz Cano','F2','iniziato'],
    ['Sofía Ramos Iglesias','F2','iniziato'], ['Álvaro Vázquez León','F2','novizzio'],
    ['Irene Castillo Marín','F2','iniziato'], ['Sergio Ortiz Peña','F2','academico'],
    ['Nuria Delgado Santos','F2','iniziato'],
    -- 15 de formas avanzadas
    ['Alejandro Blanco Núñez','F3L','iniziato'], ['Claudia Suárez Rubio','F3L','iniziato'],
    ['Rubén Herrera Gallego','F3L','academico'], ['Laura Medina Fuentes','F3L,F3D','academico'],
    ['Iván Cabrera Pascual','F3L','iniziato'], ['Andrea Lozano Crespo','F4L','academico'],
    ['Diego Márquez Soto','F4L','academico'], ['Beatriz Vega Montero','F4L,F3S','academico'],
    ['Mario Santana Esteban','F4L','academico'], ['Cristina Rojas Arias','F4L,F3D','cavaliere'],
    ['Raúl Ibáñez Cortés','F5L','academico'], ['Natalia Pardo Reyes','F5L,F4S','cavaliere'],
    ['Víctor Aguilar Mora','F5L','cavaliere'], ['Alba Carrasco Duran','F5L,F4D','cavaliere'],
    ['Óscar Nieto Bravo','F5L,F5S,F5D','cavaliere']
  ];
  v_clases jsonb := '[
    {"nombre":"Forma 1","forma":"F1","dia":2,"hora":"17:00"},
    {"nombre":"Forma 2","forma":"F2","dia":2,"hora":"18:30"},
    {"nombre":"Forma 3L","forma":"F3L","dia":4,"hora":"17:00"},
    {"nombre":"Forma 4L","forma":"F4L","dia":4,"hora":"18:30"},
    {"nombre":"Forma 5L","forma":"F5L","dia":5,"hora":"18:00"}
  ]';
  c jsonb;
  v_clase uuid;
  i int;
  v_id uuid;
  v_correo text;
  v_formas text[];
  v_slug text;
begin
  select id into v_profesor from public.perfiles
   where rol = 'profesor' and estado = 'activo' and academia_id = v_academia limit 1;
  if v_profesor is null then raise exception 'No hay profesor activo en la academia'; end if;

  for c in select * from jsonb_array_elements(v_clases) loop
    insert into public.clases (academia_id, nombre, dia, hora, profesor_id, forma)
    values (v_academia, c ->> 'nombre', (c ->> 'dia')::int, (c ->> 'hora')::time, v_profesor, (c ->> 'forma')::public.forma_codigo);
  end loop;
  for v_clase in select id from public.clases where academia_id = v_academia and nombre in ('Forma 1','Forma 2','Forma 3L','Forma 4L','Forma 5L') loop
    perform public.generar_sesiones_clase(v_clase, v_hoy);
  end loop;

  for i in 1 .. array_length(v_alumnos, 1) loop
    v_slug := lower(translate(v_alumnos[i][1], 'áéíóúÁÉÍÓÚñÑ ', 'aeiouaeiounn.'));
    v_correo := v_slug || '@seed.example.com';
    v_id := gen_random_uuid();
    insert into auth.users (
      instance_id, id, aud, role, email, email_confirmed_at, created_at, updated_at,
      raw_app_meta_data, raw_user_meta_data,
      confirmation_token, recovery_token, email_change, email_change_token_new, email_change_token_current,
      phone_change, phone_change_token, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_correo, now(), now(), now(),
      '{"provider":"email","providers":["email"]}',
      jsonb_build_object('rol','alumno','academia_id',v_academia,'nombre',v_alumnos[i][1],
        'telefono','600 000 ' || lpad(i::text, 3, '0'),
        'nacimiento', (date '1982-03-15' + (i * 200))::text),
      '', '', '', '', '', '', '', ''
    );
    update public.perfiles set estado = 'activo' where id = v_id;

    v_formas := string_to_array(v_alumnos[i][2], ',');
    insert into public.alumno_formas (alumno_id, forma)
    select v_id, f::public.forma_codigo from unnest(v_formas) f;
    insert into public.alumno_rangos (alumno_id, rango) values (v_id, v_alumnos[i][3]::public.rango_alumno);

    -- Matrícula en la clase de su forma básica o de su forma de sable largo.
    insert into public.matriculas (alumno_id, clase_id, desde)
    select v_id, cl.id, v_hoy from public.clases cl
     where cl.academia_id = v_academia and cl.forma::text = v_formas[1];
  end loop;
end $$;
