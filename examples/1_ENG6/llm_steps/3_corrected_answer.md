```
# Engineering 6 Final Examination: author input

## Exam details (required)

exam title: Engineering 6 Final Examination  
course: Engineering 6  
term: Winter 2020  
booklets: (set in GradeLoop Print)

## Instructions for students (optional)

Test Code: C
Other than i) a pencil, iii) an eraser, and iv) the exam material that was handed out, nothing else is allowed on your writing surface.
No cell phones, PDA or other electronic devices will be allowed during the exam.  LEAVE SUCH DEVICES IN A BACKPACK IN THE FRONT OF THE EXAM ROOM.
INSTRUCTIONS FOR MARKING THE ANSWERS: 
2. USE ONLY A NO. 2 PENCIL. NO PENS OR OTHER PENCILS MAY BE USED. 
3. THERE IS ONLY ONE CORRECT ANSWER FOR EACH PROBLEM. 
7. If these instructions are not clear or you are unsure about anything – get the attention of one of the proctors in the exam room and ask them to clarify the issue for you. 
DO NOT START THE EXAM UNTIL YOU ARE INSTRUCTED TO DO SO!

---

## Questions (required)

## Question 1

points: 20  
answer: mark one of A B C D E

A and B are numeric arrays. `A=[1 2;2 1]; B=[3 1;1 3];`
What does the following expression in MATLAB return? 

```matlab
>>C=A*B
```

A) C is a 3 x 3 array where the columns are A(1)*B, A(2)*B, A(3)*B
B) ??? Attempt to reference field of non-structure array 'A'.
C)
    ```matlab
    C =
         5     7
         7     5
    ```
D)
    ```matlab
    C =
         3     2
         2     3
    ```
E) None of the above

## Question 2

points: 20  
answer: mark one of A B C D E

Identify the commands that will find the positive value of $x$ for which the function $f(x)=x^2-2$ is equal to zero.

A)
    ```matlab
    >>f = @(x) x.^2-2;
    >>fzero(f,2)
    ```
B)
    ```matlab
    >>f = @(x) (x-2).^2;
    >>fzero(f,2)
    ```
C)
    ```matlab
    >>f = @(x) x.^2-2;
    >>f == 0
    ```
D)
    ```matlab
    >>f = x.^2-2;
    >>fzero(f,2)
    ```
E) None of the above

## Question 3

points: 20  
answer: mark one of A B C D E

What is displayed on screen after the following code runs.
```matlab
x=randi(100,1,100);
[minval minloc] = min(x);
disp(x(minloc) == minval)
```

A) 100
B) 0
C) 1
D) Nothing, because we don’t know what the minimum value is, nor its location
E) None of the above

## Question 4

points: 20  
answer: mark one of A B C D E

What is the result for variable x after execution of the following code? 

```matlab
y = 1:5;
x = 1; 
for(i=1:5)
    if(y(i) ~= 3);
        x = x*y(i);
    end 
end
```

A) 120
B) 40
C) 1
D) Code produces an error
E) None of the above

## Question 5

points: 20  
answer: mark one of A B C D E

The linear equations $A x = b$ needs to be solved for the $m \times 1$ column vector $x$,  where $A$ is a $m \times m$ coefficient matrix and $b$ is $m \times 1$ column vector.    The LU decomposition of the $A$ is known, where $L$ is the lower triangular matrix and $U$ is the upper triangular matrix.   For a general coefficient matrix $A$, which line of code will execute the fastest:

A) `x=inv(A)*b`
B) `x = (U\L)\b`
C) `x= U\(L\b)`
D) `x= A\b`
E) `x = U/(L/b)`

## Question 6

points: 20  
answer: mark one of A B C D E

Indicate the answer below that represents the anonymous function that calculates the square of the sine of an angle where the angle is given in degrees.

A) `SqrSine = @(ang) (sin(ang) )^2;`
B) `SqrSine = @('ang') (sind(ang) )^2;`
C) `SqrSine = @(ang) '(ang (sind(ang) )^2';`
D) `SqrSine = @(ang) ( sind(ang) )^2;`
E) None of the above

## Question 7

points: 20  
answer: mark one of A B C D E

Given a data set for x and y the execution of the command:
```matlab
>>p = polyfit(x,y,3)
```
results in:
```matlab
p =
    3.0000   -2.0000    9.0000   -15.0000
```
This result identifies the equation:

A) ![](figures/Q7_1.png)
B) ![](figures/Q7_2.png)
C) ![](figures/Q7_3.png)
D) ![](figures/Q7_4.png)
E) None of the above

## Question 8

points: 20  
answer: mark one of A B C D E

What is the command to fit a third order polynomial to a data set x_exp, y_exp?

A) `polyfit(x_exp,y_exp,3)`
B) `polyf(x_exp,y_exp,3)`
C) `polyfit(x_exp,y_exp,'cubic')`
D) `fitpoly(x_exp,y_exp,3)`
E) None of the above

## Question 9

points: 20  
answer: mark one of A B C D E

For function defined below, select the correct result when you call the function defined as Vdev(64,3)
```matlab
function Vout = Vdev(Va,par) 
%Summary of this function goes here 
%Detailed explanation goes here 
       Vout = Va^(1/par);
end
```

A) `Vout=21.3333`
B) `Vout=8`
C) `Vout=4`
D)
    ```matlab
    Vout =
        10
    ```
E) None of the above

## Question 10

points: 20  
answer: mark one of A B C D E

If         `a = [ 3 0 -2 1];` 
`b = [4 3 -1 5];` 
`c = [48 1 -3 3];` 
What command generates c? 

A) `a.b+1`
B) `3*b.^a./b`
C) `2*a^b./b`
D) `(a+b)*6-12`
E) `a.^b + b.^a`

## Question 11

points: 20  
answer: mark one of A B C D E

`[X,Y] = meshgrid(x,y)` returns 2-D grid coordinates based on the coordinates contained in vectors x and y. X is a matrix where each row is a copy of x, and Y is a matrix where each column is a copy of y.  Given that the following code has been typed in the Command Window:
```matlab
[x y] = meshgrid(-3:1, -3:1);
v = x.^2+y.^2;
```
what is the result of typing `w=flipud(v(4,:)')` in the Command Window?

A)
    ```matlab
    w =
         1
         0
         1
         4
         9
    ```
B)
    ```matlab
    w =
        9    4    1    0    1
    ```
C)
    ```matlab
    w =
         1     0     1     4     9
    ```
D)
    ```matlab
    w =
         9
         4
         1
         0
         1
    ```
E) None of the above

## Question 12

points: 20  
answer: mark one of A B C D E

What is the result of the following block of code?
```matlab
X = [22 15 8 -9];
for m = 2: length(X)
    if rem(X(m),3) ~= 0
        X(m) = X(m-1)*2;
    else
        if (m+1) > length(X)
            s = 1;
        else
            s = m+1;
        end 
        X(m) = X(m-1) + X(s)/2;
    end
end
disp(X);
```

A) `[22  26  26  63]`
B) `[11  26  52  63]`
C) `[22  26  26  31.5]`
D) `[22  26  52  63]`
E) Error message

## Question 13

points: 20  
answer: mark one of A B C D E

After running the following code, the command size(x) should return: 
```matlab
>>x=[1 3 5 7 9]; 
>>x = [x; x; x; [x’ x’ x’ x’ x’]]; 
```

A) 4 5
B) 5 4
C) 8 5
D) 5 8
E) Invalid Syntax

## Question 14

points: 20  
answer: mark one of A B C D E

You are given the following experimental data and you need to find the most reasonable functional dependence that best describes the data. The best method to pursue is a: 

![](figures/Q14.png)

A) Linear interpolation
B) Quadratic least squares regression
C) Spline interpolation
D) Piece wise linear interpolation
E) None of the above

## Question 15

points: 20  
answer: mark one of A B C D E

What is the command to create a 3x3 array M1 consisting of the last three rows and the first three columns from the matrix `F=[4 5 6 -9 8;-1 3 -5 4 5;3 -2 3 3 1;3 2 -12 1 7]`?

A) `M1=F(1:2,3:4)`
B) `M1=F(1:3,2:4)`
C) `M1=F(:,1:3)`
D) `M1=F(2:4,1:3)`
E) None of the above

## Question 16

points: 20  
answer: mark one of A B C D E

Given the code: 
```matlab
   str = "Resistance" +"Is"+"Futile";
   Z = str(11) 
```
What is the result assigned to Z? 

A) `'I'`
B) `'Futile'`
C) `'Resistance Is Futile'`
D) `'Is'`
E) None of the above

## Question 17

points: 20  
answer: mark one of A B C D E

What is displayed on screen after the following code runs.
```matlab
x=randi(100,1,100);
[minval minloc] = min(x);
disp(x(minloc) == minval)
```

A) 0
B) 1
C) 100
D) Nothing, because we don’t know what the minimum value is, nor its location
E) None of the above

## Question 18

points: 20  
answer: mark one of A B C D E

Given the array `A = [9:-4:1; 10:-4:2; 11:-4:3; 12:-4:4]`, what is the output from the command?
```matlab
>> fprintf("The 5th element of the array A is %.0f.\n",A(5));
```

A) The 5th element of the array A is 10.
B) The 5th element of the array A is 6.
C) The 5th element of the array A is 5.
D) The 5th element of the array A is 11.
E) None of the above

## Question 19

points: 20  
answer: mark one of A B C D E

If `A = [1 2 3 4 5 6 7 8 9]`, what does the following expression in MATLAB return? 
```matlab
>> B=A(reshape(eye(3),1,9)==0)
```

A)
    ```matlab
    B =
         2     3     4     6     7     8
    ```
B)
    ```matlab
    B =
         1     2     3     4     5     6     7     8     9
    ```
C)
    ```matlab
    B =
         1     5     9
    ```
D)
    ```matlab
    B =
         3     4     6     7     8
    ```
E) None of the above

## Question 20

points: 20  
answer: mark one of A B C D E

Assume only the variable named “B” has already been defined in the code as a numerical value. Which of the following will not result in an error message?

A) `B.^2 = NewVar`
B) `x = linspace(0,B,3000)`
C) `Max! = cos(2*pi*B)`
D) `x  1=B*2/pi`
E) None of the above

## Question 21

points: 20  
answer: mark one of A B C D E

If we define S and G as following
```matlab
S=struct('first',"Sam",'last',"Liu",'grade', [4,3]) ;
S.grade=[2,3]
 
G.first="Sam";
G.last="Liu";
G.grade=[2,6]
```
 
Which is correct about G and S? 

A) The code produces error because a new field grade cannot be modified after defining it.
B) The code produces error because the number of elements in the field first is different than the number of elements in the field grade.
C) G and S are the structures with the same fields and field values.
D) The code produces error because all the fields of the structure must have the same type but S is composed of numerical and string fields.
E) S is a structure with three fields.

## Question 22

points: 20  
answer: mark one of A B C D E

Which of the following code takes ten names sequentially and builds an array of structure called strct.

A)
    ```matlab
    i=1
    name=""
    prompt='Enter the name:';
    while i<11
           name=input(prompt,'s'); 
           strct(i).name=name
           i=i+1
    end
    ```
B)
    ```matlab
    i=1
    name=""
    prompt='Enter the name:';
    while ~strcmp("10",name)
           name=input(prompt,'s'); 
           strct(i).name=name
    end
    ```
C)
    ```matlab
    i=1
    name=""
    prompt='Enter the name:';
    while  ~strcmp("10",name)
           name=[name input(prompt,'s')];
    end
    strct.name=name
    ```
D)
    ```matlab
    i=1
    name=num2str([zeros(1,10)]);
    prompt='Enter the name:';
    while  i<11
           name(i)=input(prompt,'s');
           i=i+1
    end
    strct.name=name
    ```
E)
    ```matlab
    i=1
    name=""
    prompt='Enter the name:';
    while i<11
           name=input(prompt,'s'); 
           strct.name=name(i)
           i=i+1
        If i== 10
             Break;
        end
    End
    strct.name=name
    ```

## Question 23

points: 20  
answer: mark one of A B C D E

What purpose does an object serve in object oriented programming?

A) It brings together data but not operations
B) It combines different data values into an array
C) It brings together operations but not data
D) It brings together both data and operations
E) None of the above

## Question 24

points: 20  
answer: mark one of A B C D E

What is the difference between a property and a method?

A) A property contains data values and a method performs operations on data
B) A property refers to privately accessible information in a class and a method refers to publicly accessible information
C) A property refers to publicly accessible information in a class and a method refers to privately accessible information
D) A method contains data and a property performs operations on data
E) They are the same

## Question 25

points: 20  
answer: mark one of A B C D E

Which of the following invokes and returns a constructor for the class called “car” using two input parameters?

A) `myCar = car()`
B) `car = constructor(“Honda”, 2003)`
C) `car = “Honda 2003”`
D) `myCar = car(“Honda”, 2003)`
E)
    ```matlab
    myCar = car()
    myCar.construct(“Honda”)
    ```

## Question 26

points: 20  
answer: mark one of A B C D E

The following code creates an instance of the class “person”:
```matlab
        obj = person()
```
How would you call the method “Run” on this created instance? (Assume the class “person” has a publicly accessible method called “Run”.)

A) `obj = “Run”`
B) `obj.Run()`
C) `person.Run()`
D) `obj(“Run”)`
E) None of the above

## Question 27

points: 20  
answer: mark one of A B C D E

When a table is created with `table(Var1, Var2, Var3)`, the allowed dimensions of Var1, Var2, Var3 are:

A) 5x1, 5x1, 5x1
B) 1x5, 1x5, 1x5
C) 2x2, 2x2, 2x2
D) 1x2, 1x3, 1x4
E) 5x1, 5x1, 1x5

## Question 28

points: 20  
answer: mark one of A B C D E

`tableOut = table( Var1, Var2, Var3)` where `Var1 = [1;2;3]` , `Var2 = [3;4;5]`, `Var3 =[2;3;4]`
The dimensions of the tableOut are:

A) 3x4
B) 4x4
C) 3x3
D) 1x3
E) 3x1

## Question 29

points: 20  
answer: mark one of A B C D E

`tableOut = table( Var1,Var2, Var3)` where `Var1=[3;2;3]`, `Var2 = [1;2;3]` and `Var3=[1;2;3]`
The output of command  `tableOut(2:3,:)` is 

A) `[3,1,1;2,2,2]`
B) `[1,2,3;1,2,3]`
C) `[3,2,3;1;2;3]`
D) `[3,3,3;2,2,2]`
E) `[2,2,2;3,3,3]`

## Question 30

points: 20  
answer: mark one of A B C D E

`t2 = datetime(2014,2,1) + calmonths(1) + caldays(2)`, The output of t2 is

A) 02-Feb-2014
B) 03-Feb-2014
C) 03-Mar-2014
D) 04-Feb-2014
E) 04-Mar-2014

## Question 31

points: 20  
answer: mark one of A B C D E

What is the new value of the variable input after executing the following code:
```matlab
input=3.8;
rounding="floor";
if (rounding == "ceil")
   input=ceil(input);
else
   input=floor(input);
end
```

A) 3
B) 3.8
C) 4
D) 0
E) None of the above

## Question 32

points: 20  
answer: mark one of A B C D E

What is the new value of the variable time if the following code using conditionals is used:
```matlab
time=[1:2:9];
time=time(time<10 & time>4);
```

A) 1   2   3   5   7   9
B) 1   3   5   7   9
C) 5   7   9
D) 0  0 1  1  1
E) 5   7

## Question 33

points: 20  
answer: mark one of A B C D E

Given the following code to calculate the status of a patient what would be the value of the variable status:
```matlab
weight=272;
if weight<124
    status="overweight";
    if fat < 0.2
    status="healthy weight";
    end
elseif weight<168
    status="healthy weight";
elseif weight<202
    status="overweight";
    if fat < 0.3
        status="healthy weight";
    end
elseif weight>203
    status="obese";
elseif weight>271
    status="class 3 obese";
    if fat < 0.2
        status="class 2 obese";
    end
end
```

A) healthy weight
B) overweight
C) obese
D) class 2 obese
E) class 3 obese

## Question 34

points: 20  
answer: mark one of A B C D E

```matlab
a="hi";
b="5";
c="there";
e=" "
textArray=[a b c e]    
d=join(textArray)
```
What is the resulting output for d?

A) ”hi 5there”
B) "hi  5 there"
C) "hi 5 there  "
D) ”hi5there”
E) None of the above

## Question 35

points: 20  
answer: mark one of A B C D E

Given the following code, what would be the value of angle?
```matlab
angle=35;
quad=4;
reference=12;
switch (reference)
    case reference -11
        angle=angle;
    case reference -10
        angle=angle+90;
    case reference -9
        angle=180-angle;
    case reference -8
        angle=270+angle;
    otherwise 
        angle=0;
end
```

A) 35
B) 125
C) 145
D) 305
E) 0

```