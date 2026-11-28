program calcular_media
    implicit none
    real :: nota1, nota2, media
    print *, "Digite as duas notas:"
    read *, nota1, nota2
    media = (nota1 + nota2) / 2.0
    print *, "Media:", media
end program calcular_media
