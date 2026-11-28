program exemplo_if_do
    implicit none
    integer :: i
    real :: media
    media = 7.0
    if (media >= 7.0) then
        print *, "Aprovado"
    else
        print *, "Reprovado"
    end if
    do i = 1, 3
        print *, i
    end do
end program exemplo_if_do
