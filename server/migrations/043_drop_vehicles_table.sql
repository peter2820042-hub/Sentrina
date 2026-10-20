-- Migration: 043_drop_vehicles_table.sql
-- Permanently drop the vehicles table and its references

DROP TABLE IF EXISTS vehicles CASCADE;

